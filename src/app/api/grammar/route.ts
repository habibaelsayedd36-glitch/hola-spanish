import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { GRAMMAR_BY_ID } from "@/lib/content";
import { safeDay } from "@/lib/dates";
import { addSkillStats } from "@/lib/server/srs";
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
      topicId?: unknown;
      correct?: unknown;
      total?: unknown;
      day?: unknown;
      seconds?: unknown;
    };
    const topic = typeof body.topicId === "string" ? GRAMMAR_BY_ID[body.topicId] : undefined;
    if (!topic) return fail("موضوع غير معروف");
    const day = safeDay(body.day);
    const total = clampInt(body.total, 1, 30, topic.quiz.length);
    const correct = clampInt(body.correct, 0, total, 0);
    const score = Math.round((correct / total) * 100);

    const [existing] = await db
      .select()
      .from(s.grammarProgress)
      .where(
        and(eq(s.grammarProgress.profileId, profile.id), eq(s.grammarProgress.topicId, topic.id)),
      );
    const first = !existing;
    if (existing) {
      await db
        .update(s.grammarProgress)
        .set({
          bestScore: Math.max(existing.bestScore, score),
          attempts: existing.attempts + 1,
          completedAt: new Date(),
        })
        .where(eq(s.grammarProgress.id, existing.id));
    } else {
      await db
        .insert(s.grammarProgress)
        .values({ profileId: profile.id, topicId: topic.id, bestScore: score })
        .onConflictDoNothing();
    }

    await addSkillStats(profile.id, { grammar: { correct, wrong: total - correct } });
    const xp = first ? 10 + Math.round(score / 10) : 5;
    let p = await awardXp(profile, xp, "grammar", day);
    p = await patchProfile(p, { studySeconds: p.studySeconds + clampSeconds(body.seconds) });
    const { state, newAchievements } = await finalize(p, day);
    return respond(
      { state, xpGained: xp, score, first, mastered: score >= 75, newAchievements },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ نتيجة الاختبار", 500);
  }
}
