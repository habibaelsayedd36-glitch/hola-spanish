import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ITEM_BY_KEY } from "@/lib/content";
import { nextBox, nextReviewDay, type Rating } from "@/lib/srs";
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
    const body = (await req.json()) as { day?: unknown; results?: unknown; seconds?: unknown };
    const day = safeDay(body.day);
    const results = Array.isArray(body.results)
      ? body.results
          .filter(
            (r): r is { key: string; rating: unknown } =>
              !!r &&
              typeof r === "object" &&
              typeof (r as { key?: unknown }).key === "string" &&
              !!ITEM_BY_KEY[(r as { key: string }).key],
          )
          .map((r) => ({ key: r.key, rating: clampInt(r.rating, 0, 2, 1) as Rating }))
      : [];
    if (!results.length) return fail("لا توجد بطاقات للمراجعة");

    const cards = await db.select().from(s.srsCards).where(eq(s.srsCards.profileId, profile.id));
    const map = new Map(cards.map((c) => [c.itemKey, c]));
    for (const r of results) {
      const c = map.get(r.key);
      if (!c) continue;
      const box = nextBox(c.box, r.rating);
      await db
        .update(s.srsCards)
        .set({
          box,
          nextReviewDay: nextReviewDay(day, box),
          correct: c.correct + (r.rating > 0 ? 1 : 0),
          wrong: c.wrong + (r.rating === 0 ? 1 : 0),
          lastReviewedAt: new Date(),
        })
        .where(eq(s.srsCards.id, c.id));
    }

    const xp = Math.min(30, results.length * 2) + (results.length >= 10 ? 5 : 0);
    await addSkillStats(profile.id, {
      vocabulary: {
        correct: results.filter((r) => r.rating > 0).length,
        wrong: results.filter((r) => r.rating === 0).length,
      },
    });
    let p = await awardXp(profile, xp, "review", day);
    p = await patchProfile(p, {
      studySeconds: p.studySeconds + clampSeconds(body.seconds),
      reviewsDone: p.reviewsDone + results.length,
      gems: p.gems + (results.length >= 5 ? 1 : 0),
    });
    const { state, newAchievements } = await finalize(p, day);
    return respond({ state, xpGained: xp, newAchievements }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر حفظ المراجعة", 500);
  }
}
