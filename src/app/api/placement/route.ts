import { NextRequest } from "next/server";
import { safeDay } from "@/lib/dates";
import {
  awardXp,
  clampInt,
  finalize,
  getOrCreateProfile,
  patchProfile,
  respond,
} from "@/lib/server/profile";

export const dynamic = "force-dynamic";

function levelFor(correct: number, total: number): number {
  const ratio = total > 0 ? correct / total : 0;
  if (ratio >= 11 / 12) return 7;
  if (ratio >= 9 / 12) return 6;
  if (ratio >= 7 / 12) return 5;
  if (ratio >= 0.5) return 4;
  if (ratio >= 1 / 3) return 3;
  if (ratio >= 0.25) return 2;
  return 1;
}

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as { day?: unknown; correct?: unknown; total?: unknown };
    const day = safeDay(body.day);
    const total = clampInt(body.total, 1, 30, 12);
    const correct = clampInt(body.correct, 0, total, 0);
    const level = levelFor(correct, total);

    let p = profile;
    const first = !profile.placementDone;
    if (first) p = await awardXp(p, 30, "placement", day);
    p = await patchProfile(p, {
      placementLevel: Math.max(profile.placementLevel, level),
      placementDone: true,
    });
    const { state, newAchievements } = await finalize(p, day);
    return respond(
      { state, level, xpGained: first ? 30 : 0, newAchievements },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return respond({ error: "تعذّر حفظ نتيجة الاختبار" }, "", false, 500);
  }
}
