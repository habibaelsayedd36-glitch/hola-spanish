import { NextRequest } from "next/server";
import { safeDay } from "@/lib/dates";
import { fail, finalize, getOrCreateProfile, patchProfile, respond } from "@/lib/server/profile";

export const dynamic = "force-dynamic";

const ITEMS = {
  freeze: { cost: 40, label: "تجميد السلسلة" },
} as const;

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as { item?: unknown; day?: unknown };
    const item = body.item === "freeze" ? ITEMS.freeze : null;
    if (!item) return fail("منتج غير معروف");
    if (profile.gems < item.cost) return fail("الجواهر غير كافية");
    const p = await patchProfile(profile, {
      gems: profile.gems - item.cost,
      streakFreezes: profile.streakFreezes + 1,
    });
    const { state } = await finalize(p, safeDay(body.day));
    return respond({ state }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر إتمام الشراء", 500);
  }
}
