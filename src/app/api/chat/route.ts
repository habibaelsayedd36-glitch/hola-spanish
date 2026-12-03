import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { CHARACTER_BY_ID } from "@/lib/content/characters";
import { SCENARIO_BY_ID } from "@/lib/content/scenarios";
import { safeDay } from "@/lib/dates";
import { aiConfigured, askCharacter, askTutor, type ChatTurn } from "@/lib/server/ai";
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

async function saveCharacterProgress(
  profileId: string,
  characterId: string,
  turns: number,
  sceneId?: string,
  stars?: number,
): Promise<void> {
  const [existing] = await db
    .select()
    .from(s.characterProgress)
    .where(
      and(
        eq(s.characterProgress.profileId, profileId),
        eq(s.characterProgress.characterId, characterId),
      ),
    );
  let scenes: Record<string, number> = {};
  if (existing) {
    try {
      scenes = JSON.parse(existing.scenes) as Record<string, number>;
    } catch {
      scenes = {};
    }
  }
  if (sceneId && stars) scenes[sceneId] = Math.max(scenes[sceneId] ?? 0, stars);
  if (existing) {
    await db
      .update(s.characterProgress)
      .set({
        scenes: JSON.stringify(scenes),
        messages: existing.messages + turns,
        lastAt: new Date(),
      })
      .where(eq(s.characterProgress.id, existing.id));
  } else {
    await db
      .insert(s.characterProgress)
      .values({
        profileId,
        characterId,
        scenes: JSON.stringify(scenes),
        messages: turns,
      })
      .onConflictDoNothing();
  }
}

function parseHistory(v: unknown): ChatTurn[] {
  return Array.isArray(v)
    ? v
        .filter(
          (m): m is ChatTurn =>
            !!m &&
            typeof m === "object" &&
            ((m as { role?: unknown }).role === "user" ||
              (m as { role?: unknown }).role === "assistant") &&
            typeof (m as { content?: unknown }).content === "string",
        )
        .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }))
    : [];
}

export async function GET() {
  try {
    const { profile, created } = await getOrCreateProfile();
    const rows = await db
      .select()
      .from(s.chatMessages)
      .where(eq(s.chatMessages.profileId, profile.id))
      .orderBy(desc(s.chatMessages.id))
      .limit(40);
    return respond(
      {
        aiAvailable: aiConfigured(),
        messages: rows.reverse().map((r) => ({
          role: r.role,
          content: r.content,
          correction: r.correction,
        })),
      },
      profile.id,
      created,
    );
  } catch (e) {
    console.error(e);
    return fail("تعذّر تحميل المحادثة", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { profile, created } = await getOrCreateProfile();
    const body = (await req.json()) as {
      mode?: unknown;
      day?: unknown;
      seconds?: unknown;
      scenarioId?: unknown;
      characterId?: unknown;
      sceneId?: unknown;
      correct?: unknown;
      total?: unknown;
      turns?: unknown;
      words?: unknown;
      corrections?: unknown;
      goalsDone?: unknown;
      lines?: unknown;
      score?: unknown;
      goalIndex?: unknown;
      message?: unknown;
      history?: unknown;
      memory?: unknown;
    };
    const day = safeDay(body.day);
    const seconds = clampSeconds(body.seconds);

    // ١) سيناريو سريع
    if (body.mode === "scenario") {
      const scenario =
        typeof body.scenarioId === "string" ? SCENARIO_BY_ID[body.scenarioId] : undefined;
      if (!scenario) return fail("سيناريو غير معروف");
      const total = clampInt(body.total, 1, 20, 1);
      const correct = clampInt(body.correct, 0, total, 0);
      const xp = 5 + Math.round((correct / total) * 10);
      await addSkillStats(profile.id, { speaking: { correct, wrong: total - correct } });
      let p = await awardXp(profile, xp, "chat", day);
      p = await patchProfile(p, {
        chatsDone: p.chatsDone + 1,
        studySeconds: p.studySeconds + seconds,
      });
      const { state, newAchievements } = await finalize(p, day);
      return respond({ state, xpGained: xp, newAchievements }, profile.id, created);
    }

    // ٢) محادثة مع شخصية (وضع التدريب المحلي)
    if (body.mode === "character") {
      const character =
        typeof body.characterId === "string" ? CHARACTER_BY_ID[body.characterId] : undefined;
      if (!character) return fail("شخصية غير معروفة");
      const scene =
        typeof body.sceneId === "string"
          ? character.scenes.find((x) => x.id === body.sceneId)
          : undefined;
      const turns = clampInt(body.turns, 0, 300, 0);
      const corrections = clampInt(body.corrections, 0, 300, 0);
      const goalsTotal = scene?.goals.length ?? 0;
      const goalsDone = clampInt(body.goalsDone, 0, goalsTotal, 0);
      const stars = scene
        ? goalsDone >= goalsTotal
          ? 3
          : goalsDone >= Math.ceil(goalsTotal / 2)
            ? 2
            : 1
        : 0;
      await saveCharacterProgress(profile.id, character.id, turns, scene?.id, stars);
      await addSkillStats(profile.id, {
        speaking: { correct: Math.max(0, turns - corrections), wrong: corrections },
      });
      const xp = Math.min(30, 5 + turns) + (stars === 3 ? 10 : 0);
      let p = await awardXp(profile, xp, "chat", day);
      p = await patchProfile(p, {
        chatsDone: p.chatsDone + 1,
        studySeconds: p.studySeconds + seconds,
      });
      const { state, newAchievements } = await finalize(p, day);
      return respond({ state, xpGained: xp, stars, newAchievements }, profile.id, created);
    }

    // ٣) تدريب النطق مع الشخصية
    if (body.mode === "shadowing") {
      const character =
        typeof body.characterId === "string" ? CHARACTER_BY_ID[body.characterId] : undefined;
      if (!character) return fail("شخصية غير معروفة");
      const lines = clampInt(body.lines, 1, 30, 1);
      const score = clampInt(body.score, 0, 100, 0);
      await saveCharacterProgress(profile.id, character.id, lines);
      const good = Math.round((lines * score) / 100);
      await addSkillStats(profile.id, { speaking: { correct: good, wrong: lines - good } });
      const xp = 5 + Math.round(score / 10);
      let p = await awardXp(profile, xp, "chat", day);
      p = await patchProfile(p, { studySeconds: p.studySeconds + seconds });
      const { state, newAchievements } = await finalize(p, day);
      return respond({ state, xpGained: xp, newAchievements }, profile.id, created);
    }

    // ٤) محادثة مع شخصية بالذكاء الاصطناعي
    if (body.mode === "character-ai") {
      const character =
        typeof body.characterId === "string" ? CHARACTER_BY_ID[body.characterId] : undefined;
      if (!character) return fail("شخصية غير معروفة");
      if (!aiConfigured()) {
        return fail("الذكاء الاصطناعي غير مفعّل على الخادم", 503);
      }
      const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
      if (!message) return fail("اكتب رسالة أولاً");
      const history = parseHistory(body.history);
      const scene =
        typeof body.sceneId === "string"
          ? character.scenes.find((x) => x.id === body.sceneId)
          : undefined;
      const memory =
        body.memory && typeof body.memory === "object"
          ? (body.memory as Record<string, unknown>)
          : {};
      let reply;
      try {
        reply = await askCharacter(character, {
          message,
          history,
          memory,
          scene: scene ? { title: scene.title, goals: scene.goals.map((g) => ({ ask: g.ask })) } : null,
          goalIndex: clampInt(body.goalIndex, 0, 50, 0),
        });
      } catch (err) {
        console.error(err);
        return fail("تعذّر الوصول إلى الشخصية الآن. حاول مرة أخرى.", 502);
      }
      await db.insert(s.chatMessages).values([
        { profileId: profile.id, character: character.id, role: "user", content: message },
        {
          profileId: profile.id,
          character: character.id,
          role: "assistant",
          content: reply.reply,
          correction: reply.correction ? JSON.stringify(reply.correction) : null,
        },
      ]);
      await saveCharacterProgress(profile.id, character.id, 1, scene?.id, 1);
      let p = await awardXp(profile, 2, "chat", day);
      if (history.length === 0) p = await patchProfile(p, { chatsDone: p.chatsDone + 1 });
      const { state } = await finalize(p, day);
      return respond({ reply, state }, profile.id, created);
    }

    // ٥) المعلم الذكي الحر
    if (!aiConfigured()) {
      return fail("المحادثة الذكية غير مفعّلة على الخادم. أضف مفتاح AI_API_KEY لتفعيلها.", 503);
    }
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
    if (!message) return fail("اكتب رسالة أولاً");
    const history = parseHistory(body.history);

    let reply;
    try {
      reply = await askTutor(history, message);
    } catch (err) {
      console.error(err);
      return fail("تعذّر الوصول إلى المعلم الذكي الآن. حاول مرة أخرى.", 502);
    }

    await db.insert(s.chatMessages).values([
      { profileId: profile.id, role: "user", content: message },
      {
        profileId: profile.id,
        role: "assistant",
        content: reply.reply,
        correction: reply.correction ? JSON.stringify(reply.correction) : null,
      },
    ]);
    let p = await awardXp(profile, 2, "chat", day);
    if (history.length === 0) p = await patchProfile(p, { chatsDone: p.chatsDone + 1 });
    const { state } = await finalize(p, day);
    return respond({ reply, state }, profile.id, created);
  } catch (e) {
    console.error(e);
    return fail("حدث خطأ في المحادثة", 500);
  }
}
