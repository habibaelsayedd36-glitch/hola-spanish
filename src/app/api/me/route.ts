import { NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { safeDay } from "@/lib/dates";
import { fail, finalize, getOrCreateProfile, patchProfile, respond } from "@/lib/server/profile";

export const dynamic = "force-dynamic";

const GOALS = [10, 20, 30, 50];

export async function GET(req: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const day = safeDay(req.nextUrl.searchParams.get("day"));
    const { profile, created } = await getOrCreateProfile();
    const { state } = await finalize(profile, day);
    return respond({ state }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر تحميل بياناتك", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as {
      name?: unknown;
      avatar?: unknown;
      dailyGoal?: unknown;
      variant?: unknown;
      day?: unknown;
    };
    const patch: Record<string, unknown> = {};
    if (typeof body.name === "string") {
      const name = body.name.trim().slice(0, 24);
      if (!name) return fail("الاسم لا يمكن أن يكون فارغاً");
      patch.name = name;
    }
    if (typeof body.avatar === "string" && body.avatar.length <= 8) {
      patch.avatar = body.avatar;
    }
    if (typeof body.dailyGoal === "number" && GOALS.includes(body.dailyGoal)) {
      patch.dailyGoal = body.dailyGoal;
    }
    if (body.variant === "es" || body.variant === "latam") patch.variant = body.variant;
    const updated = Object.keys(patch).length ? await patchProfile(profile, patch) : profile;
    const { state } = await finalize(updated, safeDay(body.day));
    return respond({ state }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("تعذّر تحديث الملف الشخصي", 500);
  }
}
