import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import * as s from "@/db/schema";
import { safeDay } from "@/lib/dates";
import { awardXp, fail, finalize, getOrCreateProfile, patchProfile, respond } from "@/lib/server/profile";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as { day?: unknown };
    const day = safeDay(body.day);

    const [claimed] = await db
      .select({ id: s.xpEvents.id })
      .from(s.xpEvents)
      .where(and(
        eq(s.xpEvents.profileId, profile.id),
        eq(s.xpEvents.day, day),
        eq(s.xpEvents.source, "daily-challenge"),
      ))
      .limit(1);

    if (claimed) {
      const { state } = await finalize(profile, day);
      return respond({ state, completed: true, alreadyClaimed: true, xpGained: 0 }, profile.id, created);
    }

    const [lessonToday] = await db
      .select({ id: s.xpEvents.id })
      .from(s.xpEvents)
      .where(and(
        eq(s.xpEvents.profileId, profile.id),
        eq(s.xpEvents.day, day),
        eq(s.xpEvents.source, "lesson"),
      ))
      .limit(1);

    if (!lessonToday) return fail("كمّل درسًا واحدًا على الأقل الأول عشان تفتح مكافأة التحدي.");

    let updated = await awardXp(profile, 15, "daily-challenge", day);
    updated = await patchProfile(updated, { gems: updated.gems + 2 });
    const { state, newAchievements } = await finalize(updated, day);
    return respond({ state, completed: true, xpGained: 15, gemsGained: 2, newAchievements }, profile.id, created);
  } catch (error) {
    console.error(error);
    return fail("تعذّر استلام مكافأة التحدي اليومي", 500);
  }
}
