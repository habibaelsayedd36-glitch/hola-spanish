import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ITEM_BY_KEY } from "@/lib/content";
import { safeDay } from "@/lib/dates";
import { fail, finalize, getOrCreateProfile, respond } from "@/lib/server/profile";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as { key?: unknown; day?: unknown };
    const key = typeof body.key === "string" ? body.key : "";
    if (!ITEM_BY_KEY[key]) return fail("عنصر غير معروف");
    const [existing] = await db
      .select()
      .from(s.savedWords)
      .where(and(eq(s.savedWords.profileId, profile.id), eq(s.savedWords.itemKey, key)));
    if (existing) {
      await db.delete(s.savedWords).where(eq(s.savedWords.id, existing.id));
    } else {
      await db
        .insert(s.savedWords)
        .values({ profileId: profile.id, itemKey: key })
        .onConflictDoNothing();
    }
    const { state } = await finalize(profile, safeDay(body.day));
    return respond({ state, saved: !existing }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر تحديث دفتر الكلمات", 500);
  }
}
