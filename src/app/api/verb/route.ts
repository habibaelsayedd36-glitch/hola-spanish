import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { TENSE_BY_ID, VERB_BY_INF, type Tense } from "@/lib/content/verbs";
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
      verb?: unknown;
      tense?: unknown;
      correct?: unknown;
      wrong?: unknown;
      seconds?: unknown;
    };
    const verb = typeof body.verb === "string" ? VERB_BY_INF[body.verb] : undefined;
    const tense = typeof body.tense === "string" ? TENSE_BY_ID[body.tense as Tense] : undefined;
    if (!verb || !tense) return fail("فعل أو زمن غير معروف");
    const day = safeDay(body.day);
    const correct = clampInt(body.correct, 0, 60, 0);
    const wrong = clampInt(body.wrong, 0, 60, 0);
    if (correct + wrong === 0) return fail("لا توجد إجابات");

    const [existing] = await db
      .select()
      .from(s.verbStats)
      .where(
        and(
          eq(s.verbStats.profileId, profile.id),
          eq(s.verbStats.verb, verb.inf),
          eq(s.verbStats.tense, tense.id),
        ),
      );
    if (existing) {
      await db
        .update(s.verbStats)
        .set({
          correct: existing.correct + correct,
          wrong: existing.wrong + wrong,
          lastAt: new Date(),
        })
        .where(eq(s.verbStats.id, existing.id));
    } else {
      await db.insert(s.verbStats).values({
        profileId: profile.id,
        verb: verb.inf,
        tense: tense.id,
        correct,
        wrong,
      });
    }

    const xp = Math.min(30, correct * 2);
    await addSkillStats(profile.id, { verbs: { correct, wrong } });
    let p = await awardXp(profile, xp, "verb", day);
    p = await patchProfile(p, { studySeconds: p.studySeconds + clampSeconds(body.seconds) });
    const { state, newAchievements } = await finalize(p, day);
    return respond({ state, xpGained: xp, newAchievements }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ تدريب الأفعال", 500);
  }
}
