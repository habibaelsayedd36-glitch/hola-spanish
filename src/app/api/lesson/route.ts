import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { LESSON_BY_ID, lessonItemKeys } from "@/lib/content";
import { safeDay } from "@/lib/dates";
import { addSkillStats, applySrsResults, ensureCards, skillsFromResults } from "@/lib/server/srs";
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

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as {
      lessonId?: unknown;
      correct?: unknown;
      total?: unknown;
      day?: unknown;
      seconds?: unknown;
      results?: unknown;
    };
    const lesson = typeof body.lessonId === "string" ? LESSON_BY_ID[body.lessonId] : undefined;
    if (!lesson) return fail("درس غير معروف");
    const day = safeDay(body.day);
    const total = clampInt(body.total, 1, 200, 1);
    const correct = clampInt(body.correct, 0, total, 0);
    const accuracy = Math.round((correct / total) * 100);

    const results = Array.isArray(body.results)
      ? body.results
          .filter(
            (r): r is { key: string; ok: unknown; kind?: unknown } =>
              !!r &&
              typeof r === "object" &&
              typeof (r as { key?: unknown }).key === "string" &&
              (r as { key: string }).key.startsWith(`${lesson.id}#`),
          )
          .map((r) => ({ key: r.key, ok: !!r.ok, kind: r.kind }))
      : [];

    const [existing] = await db
      .select()
      .from(s.lessonProgress)
      .where(
        and(eq(s.lessonProgress.profileId, profile.id), eq(s.lessonProgress.lessonId, lesson.id)),
      );
    const first = !existing;
    if (existing) {
      await db
        .update(s.lessonProgress)
        .set({
          bestAccuracy: Math.max(existing.bestAccuracy, accuracy),
          attempts: existing.attempts + 1,
          completedAt: new Date(),
        })
        .where(eq(s.lessonProgress.id, existing.id));
    } else {
      await db
        .insert(s.lessonProgress)
        .values({ profileId: profile.id, lessonId: lesson.id, bestAccuracy: accuracy })
        .onConflictDoNothing();
    }

    await applySrsResults(
      profile.id,
      results.map((r) => ({ key: r.key, ok: r.ok })),
      day,
    );
    await ensureCards(profile.id, lessonItemKeys(lesson), day);
    await addSkillStats(profile.id, skillsFromResults(results));

    const xp = first ? 15 + Math.round(accuracy / 10) : 5 + Math.round(accuracy / 20);
    const gems = first ? 5 : 1;
    let p = await awardXp(profile, xp, "lesson", day);
    p = await patchProfile(p, {
      gems: p.gems + gems,
      studySeconds: p.studySeconds + clampSeconds(body.seconds),
    });
    const { state, newAchievements } = await finalize(p, day);
    return respond(
      { state, xpGained: xp, gemsGained: gems, first, accuracy, newAchievements },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ نتيجة الدرس", 500);
  }
}
