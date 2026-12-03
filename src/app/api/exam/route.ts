import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ITEM_BY_KEY, UNIT_BY_ID } from "@/lib/content";
import { safeDay } from "@/lib/dates";
import { addSkillStats, applySrsResults, skillsFromResults } from "@/lib/server/srs";
import {
  awardXp,
  clampInt,
  clampSeconds,
  fail,
  finalize,
  getOrCreateProfile,
  patchProfile,
  respond,
} from "@/lib/server/profile";

export const dynamic = "force-dynamic";

export const PASS_MARK = 80;

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as {
      unitId?: unknown;
      correct?: unknown;
      total?: unknown;
      day?: unknown;
      seconds?: unknown;
      results?: unknown;
    };
    const unit = typeof body.unitId === "string" ? UNIT_BY_ID[body.unitId] : undefined;
    if (!unit) return fail("وحدة غير معروفة");
    const day = safeDay(body.day);
    const total = clampInt(body.total, 1, 200, 1);
    const correct = clampInt(body.correct, 0, total, 0);
    const score = Math.round((correct / total) * 100);
    const passed = score >= PASS_MARK;

    const results = Array.isArray(body.results)
      ? body.results
          .filter(
            (r): r is { key: string; ok: unknown; kind?: unknown } =>
              !!r &&
              typeof r === "object" &&
              typeof (r as { key?: unknown }).key === "string" &&
              !!ITEM_BY_KEY[(r as { key: string }).key],
          )
          .map((r) => ({ key: r.key, ok: !!r.ok, kind: r.kind }))
      : [];

    const [existing] = await db
      .select()
      .from(s.unitExams)
      .where(and(eq(s.unitExams.profileId, profile.id), eq(s.unitExams.unitId, unit.id)));
    const firstPass = passed && !existing?.passed;
    if (existing) {
      await db
        .update(s.unitExams)
        .set({
          bestScore: Math.max(existing.bestScore, score),
          attempts: existing.attempts + 1,
          passed: existing.passed || passed,
          completedAt: new Date(),
        })
        .where(eq(s.unitExams.id, existing.id));
    } else {
      await db
        .insert(s.unitExams)
        .values({ profileId: profile.id, unitId: unit.id, bestScore: score, passed })
        .onConflictDoNothing();
    }

    if (passed) {
      for (const lesson of unit.lessons) {
        const [lp] = await db
          .select()
          .from(s.lessonProgress)
          .where(
            and(
              eq(s.lessonProgress.profileId, profile.id),
              eq(s.lessonProgress.lessonId, lesson.id),
            ),
          );
        if (lp) {
          if (lp.bestAccuracy < score) {
            await db
              .update(s.lessonProgress)
              .set({ bestAccuracy: score })
              .where(eq(s.lessonProgress.id, lp.id));
          }
        } else {
          await db
            .insert(s.lessonProgress)
            .values({ profileId: profile.id, lessonId: lesson.id, bestAccuracy: score })
            .onConflictDoNothing();
        }
      }
    }

    await applySrsResults(
      profile.id,
      results.map((r) => ({ key: r.key, ok: r.ok })),
      day,
    );
    await addSkillStats(profile.id, skillsFromResults(results));

    const xp = firstPass ? 40 : passed ? 10 : 5;
    let p = await awardXp(profile, xp, "exam", day);
    p = await patchProfile(p, {
      gems: p.gems + (firstPass ? 10 : 0),
      studySeconds: p.studySeconds + clampSeconds(body.seconds),
    });
    const { state, newAchievements } = await finalize(p, day);
    return respond(
      { state, xpGained: xp, passed, score, firstPass, newAchievements },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ نتيجة الاختبار", 500);
  }
}
