import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { STORY_BY_ID } from "@/lib/content/stories";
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
      day?: unknown;
      storyId?: unknown;
      score?: unknown;
      total?: unknown;
      seconds?: unknown;
    };
    const story = typeof body.storyId === "string" ? STORY_BY_ID[body.storyId] : undefined;
    if (!story) return fail("قصة غير معروفة");
    const day = safeDay(body.day);
    const total = clampInt(body.total, 1, 20, story.questions.length);
    const score = clampInt(body.score, 0, total, 0);

    const [existing] = await db
      .select()
      .from(s.storyProgress)
      .where(
        and(eq(s.storyProgress.profileId, profile.id), eq(s.storyProgress.storyId, story.id)),
      );
    const first = !existing;
    if (existing) {
      await db
        .update(s.storyProgress)
        .set({ bestScore: Math.max(existing.bestScore, score), completedAt: new Date() })
        .where(eq(s.storyProgress.id, existing.id));
    } else {
      await db
        .insert(s.storyProgress)
        .values({ profileId: profile.id, storyId: story.id, bestScore: score })
        .onConflictDoNothing();
    }

    const xp = first ? 15 : score / total >= 0.6 ? 5 : 0;
    await addSkillStats(profile.id, { reading: { correct: score, wrong: total - score } });
    let p = await awardXp(profile, xp, "story", day);
    p = await patchProfile(p, { studySeconds: p.studySeconds + clampSeconds(body.seconds) });
    const { state, newAchievements } = await finalize(p, day);
    return respond({ state, xpGained: xp, first, newAchievements }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ نتيجة القصة", 500);
  }
}
