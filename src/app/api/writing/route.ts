import { NextRequest } from "next/server";
import { db } from "@/db";
import * as s from "@/db/schema";
import { WRITING_BY_ID, evaluateWriting } from "@/lib/content/writing";
import { safeDay } from "@/lib/dates";
import { aiConfigured, gradeWriting } from "@/lib/server/ai";
import { addSkillStats } from "@/lib/server/srs";
import {
  awardXp,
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
      promptId?: unknown;
      text?: unknown;
      day?: unknown;
      seconds?: unknown;
    };
    const prompt = typeof body.promptId === "string" ? WRITING_BY_ID[body.promptId] : undefined;
    if (!prompt) return fail("موضوع غير معروف");
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 1500) : "";
    if (text.length < 10) return fail("اكتب فقرة أطول قليلاً قبل الإرسال");
    const day = safeDay(body.day);

    const result = evaluateWriting(prompt, text);
    const ai = aiConfigured() ? await gradeWriting(prompt.task, text) : null;

    await db.insert(s.writingSubmissions).values({
      profileId: profile.id,
      promptId: prompt.id,
      text,
      score: result.score,
      feedback: JSON.stringify({ checks: result.checks, ai }),
    });
    await addSkillStats(profile.id, {
      writing: {
        correct: result.checks.filter((c) => c.ok).length,
        wrong: result.checks.filter((c) => !c.ok).length,
      },
    });

    const xp = result.score >= 60 ? 10 + Math.round(result.score / 10) : 5;
    let p = await awardXp(profile, xp, "writing", day);
    p = await patchProfile(p, { studySeconds: p.studySeconds + clampSeconds(body.seconds) });
    const { state, newAchievements } = await finalize(p, day);
    return respond(
      { state, xpGained: xp, score: result.score, words: result.words, checks: result.checks, ai, newAchievements },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return fail("تعذّر تصحيح النص", 500);
  }
}
