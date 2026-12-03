import { NextResponse } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import type { AppState, LeaderRow, Profile, SkillStat } from "../types";
import { addDays, diffDays } from "../dates";
import { ACHIEVEMENTS, type AchStats } from "../content/achievements";
import { CEFR_LEVELS, GRAMMAR, UNITS } from "../content";
import { auth } from "@/lib/auth/server";

export async function currentProfile(): Promise<s.ProfileRow | null> {
  const { data: session } = await auth.getSession();
  const id = session?.user?.id;
  if (!id) return null;
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, id));
  return p ?? null;
}

let seeding: Promise<void> | null = null;

const DEMO_USERS: [string, string, number][] = [
  ["Sofía", "🇪🇸", 420],
  ["Carlos", "🇲🇽", 365],
  ["Nour", "🇪🇬", 290],
  ["Layla", "🇲🇦", 240],
  ["Omar", "🇸🇦", 180],
  ["Mona", "🇪🇬", 120],
  ["Lucas", "🇦🇷", 60],
];

async function ensureDemo(): Promise<void> {
  const existing = await db
    .select({ id: s.profiles.id })
    .from(s.profiles)
    .where(eq(s.profiles.isDemo, true))
    .limit(1);
  if (existing.length) return;
  const today = new Date().toISOString().slice(0, 10);
  for (const [name, avatar, xp] of DEMO_USERS) {
    const id = `demo-${name.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}`;
    await db
      .insert(s.profiles)
      .values({
        id,
        name,
        avatar,
        xp: xp * 6,
        streak: 3 + (xp % 9),
        longestStreak: 5 + (xp % 14),
        lastActiveDay: today,
        isDemo: true,
      })
      .onConflictDoNothing();
    const parts = [0.4, 0.25, 0.2, 0.15].map((f) => Math.round(xp * f));
    const sum = parts.reduce((a, b) => a + b, 0);
    parts[0] += xp - sum;
    await db.insert(s.xpEvents).values(
      parts.map((amount, i) => ({
        profileId: id,
        amount,
        source: "lesson",
        day: addDays(today, -i),
      })),
    );
  }
}

export async function getOrCreateProfile(): Promise<{ profile: s.ProfileRow; created: boolean }> {
  const existing = await currentProfile();
  if (existing) return { profile: existing, created: false };
  seeding ??= ensureDemo().finally(() => {
    seeding = null;
  });
  await seeding;
  const { data: session } = await auth.getSession();
  const id = session?.user?.id;
  if (!id) throw new Error("Unauthorized");
  const [profile] = await db.insert(s.profiles).values({ id, name: session.user.name || "متعلم" }).returning();
  return { profile, created: true };
}

function toProfile(p: s.ProfileRow): Profile {
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    dailyGoal: p.dailyGoal,
    xp: p.xp,
    gems: p.gems,
    streak: p.streak,
    longestStreak: p.longestStreak,
    streakFreezes: p.streakFreezes,
    placementLevel: p.placementLevel,
    placementDone: p.placementDone,
    reviewsDone: p.reviewsDone,
    chatsDone: p.chatsDone,
    variant: p.variant,
    studySeconds: p.studySeconds,
    createdAt: p.createdAt.toISOString(),
  };
}

async function leaderboard(day: string, meId: string): Promise<LeaderRow[]> {
  const from = addDays(day, -6);
  const rows = await db
    .select({
      id: s.profiles.id,
      name: s.profiles.name,
      avatar: s.profiles.avatar,
      isDemo: s.profiles.isDemo,
      xp: sql<number>`coalesce(sum(${s.xpEvents.amount}), 0)::int`,
    })
    .from(s.profiles)
    .leftJoin(
      s.xpEvents,
      and(eq(s.xpEvents.profileId, s.profiles.id), gte(s.xpEvents.day, from)),
    )
    .where(sql`${s.profiles.isDemo} = true or ${s.profiles.id} = ${meId}`)
    .groupBy(s.profiles.id)
    .orderBy(sql`coalesce(sum(${s.xpEvents.amount}), 0) desc`)
    .limit(12);
  return rows.map((r) => ({ ...r, isMe: r.id === meId }));
}

async function buildState(
  profile: s.ProfileRow,
  day: string,
): Promise<{ state: AppState; stats: AchStats }> {
  const from = addDays(day, -6);
  const pid = profile.id;
  const [lessons, events, cards, stories, verbs, ach, board, grammar, exams, saved, skills, writing, chars] =
    await Promise.all([
      db.select().from(s.lessonProgress).where(eq(s.lessonProgress.profileId, pid)),
      db
        .select()
        .from(s.xpEvents)
        .where(and(eq(s.xpEvents.profileId, pid), gte(s.xpEvents.day, from))),
      db.select().from(s.srsCards).where(eq(s.srsCards.profileId, pid)),
      db.select().from(s.storyProgress).where(eq(s.storyProgress.profileId, pid)),
      db.select().from(s.verbStats).where(eq(s.verbStats.profileId, pid)),
      db.select().from(s.userAchievements).where(eq(s.userAchievements.profileId, pid)),
      leaderboard(day, pid),
      db.select().from(s.grammarProgress).where(eq(s.grammarProgress.profileId, pid)),
      db.select().from(s.unitExams).where(eq(s.unitExams.profileId, pid)),
      db.select().from(s.savedWords).where(eq(s.savedWords.profileId, pid)),
      db.select().from(s.skillStats).where(eq(s.skillStats.profileId, pid)),
      db.select().from(s.writingSubmissions).where(eq(s.writingSubmissions.profileId, pid)),
      db.select().from(s.characterProgress).where(eq(s.characterProgress.profileId, pid)),
    ]);

  const lessonMap: AppState["lessons"] = {};
  for (const l of lessons) {
    lessonMap[l.lessonId] = { bestAccuracy: l.bestAccuracy, attempts: l.attempts };
  }

  const byDay = new Map<string, number>();
  for (const e of events) byDay.set(e.day, (byDay.get(e.day) ?? 0) + e.amount);
  const weekXp = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(day, i - 6);
    return { day: d, xp: byDay.get(d) ?? 0 };
  });

  const cardMap: AppState["cards"] = {};
  const dueKeys: string[] = [];
  for (const c of cards) {
    cardMap[c.itemKey] = { box: c.box, next: c.nextReviewDay, correct: c.correct, wrong: c.wrong };
    if (c.nextReviewDay <= day) dueKeys.push(c.itemKey);
  }
  dueKeys.sort((a, b) => (cardMap[a].box ?? 0) - (cardMap[b].box ?? 0));

  const storyMap: AppState["stories"] = {};
  for (const st of stories) storyMap[st.storyId] = st.bestScore;

  const verbMap: AppState["verbs"] = {};
  let verbCorrect = 0;
  for (const v of verbs) {
    verbMap[`${v.verb}:${v.tense}`] = { correct: v.correct, wrong: v.wrong };
    verbCorrect += v.correct;
  }

  const grammarMap: Record<string, number> = {};
  for (const g of grammar) grammarMap[g.topicId] = g.bestScore;

  const examMap: AppState["exams"] = {};
  for (const e of exams) examMap[e.unitId] = { best: e.bestScore, passed: e.passed };

  const skillMap: Record<string, SkillStat> = {};
  for (const k of skills) skillMap[k.skill] = { correct: k.correct, wrong: k.wrong };

  const writingMap: Record<string, number> = {};
  for (const w of writing) {
    writingMap[w.promptId] = Math.max(writingMap[w.promptId] ?? 0, w.score);
  }

  const charMap: AppState["characters"] = {};
  let chatTurns = 0;
  let missionsDone = 0;
  for (const c of chars) {
    let scenes: Record<string, number> = {};
    try {
      scenes = JSON.parse(c.scenes) as Record<string, number>;
    } catch {
      scenes = {};
    }
    charMap[c.characterId] = { scenes, messages: c.messages };
    chatTurns += c.messages;
    missionsDone += Object.values(scenes).filter((v) => v > 0).length;
  }

  const unitDone = (id: string) => {
    const u = UNITS.find((x) => x.id === id);
    return !!u && u.lessons.every((l) => lessonMap[l.id]);
  };
  const levelsDone = CEFR_LEVELS.filter((lv) => lv.units.every(unitDone)).length;

  const stats: AchStats = {
    xp: profile.xp,
    streak: profile.streak,
    longestStreak: profile.longestStreak,
    lessonsDone: lessons.length,
    perfectLessons: lessons.filter((l) => l.bestAccuracy >= 100).length,
    unitsDone: UNITS.filter((u) => u.lessons.every((l) => lessonMap[l.id])).length,
    cardsCount: cards.length,
    verbCorrect,
    storiesDone: stories.length,
    chatsDone: profile.chatsDone,
    reviewsDone: profile.reviewsDone,
    placementDone: profile.placementDone,
    grammarDone: grammar.filter((g) => g.bestScore >= 75).length,
    grammarTotal: GRAMMAR.length,
    examsPassed: exams.filter((e) => e.passed).length,
    writingDone: Object.keys(writingMap).length,
    savedCount: saved.length,
    levelsDone,
    studySeconds: profile.studySeconds,
    charactersMet: chars.length,
    missionsDone,
    chatTurns,
  };

  const state: AppState = {
    profile: toProfile(profile),
    lessons: lessonMap,
    todayXp: byDay.get(day) ?? 0,
    dailyLessonDone: events.some((event) => event.day === day && event.source === "lesson"),
    dailyChallengeDone: events.some((event) => event.day === day && event.source === "daily-challenge"),
    weekXp,
    dueKeys,
    learnedCount: cards.length,
    cards: cardMap,
    achievements: ach.map((a) => a.achievementId),
    stories: storyMap,
    verbs: verbMap,
    grammar: grammarMap,
    exams: examMap,
    savedKeys: saved.map((x) => x.itemKey),
    skills: skillMap,
    writing: writingMap,
    characters: charMap,
    chatTurns,
    leaderboard: board,
    aiAvailable: !!(process.env.AI_API_KEY || process.env.OPENAI_API_KEY),
  };
  return { state, stats };
}

export async function finalize(
  profile: s.ProfileRow,
  day: string,
): Promise<{ state: AppState; newAchievements: string[] }> {
  const { state, stats } = await buildState(profile, day);
  const have = new Set(state.achievements);
  const fresh = ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.check(stats)).map((a) => a.id);
  if (fresh.length) {
    await db
      .insert(s.userAchievements)
      .values(fresh.map((id) => ({ profileId: profile.id, achievementId: id })))
      .onConflictDoNothing();
    state.achievements = [...state.achievements, ...fresh];
  }
  return { state, newAchievements: fresh };
}

export async function awardXp(
  profile: s.ProfileRow,
  amount: number,
  source: string,
  day: string,
): Promise<s.ProfileRow> {
  if (amount > 0) {
    await db.insert(s.xpEvents).values({ profileId: profile.id, amount, source, day });
  }
  let streak = profile.streak;
  let longest = profile.longestStreak;
  let freezes = profile.streakFreezes;
  let last = profile.lastActiveDay;
  if (amount > 0 && last !== day) {
    const gap = last ? diffDays(last, day) : 999;
    if (gap === 1) streak += 1;
    else if (gap === 2 && freezes > 0) {
      freezes -= 1;
      streak += 1;
    } else streak = 1;
    last = day;
    if (streak > longest) longest = streak;
  }
  const [updated] = await db
    .update(s.profiles)
    .set({
      xp: sql`${s.profiles.xp} + ${amount}`,
      streak,
      longestStreak: longest,
      lastActiveDay: last,
      streakFreezes: freezes,
    })
    .where(eq(s.profiles.id, profile.id))
    .returning();
  return updated;
}

export async function patchProfile(
  profile: s.ProfileRow,
  patch: Partial<typeof s.profiles.$inferInsert>,
): Promise<s.ProfileRow> {
  const [updated] = await db
    .update(s.profiles)
    .set(patch)
    .where(eq(s.profiles.id, profile.id))
    .returning();
  return updated;
}

export function respond(
  data: Record<string, unknown>,
  profileId: string,
  created: boolean,
  status = 200,
): NextResponse {
  const res = NextResponse.json(data, { status });
  return res;
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function clampInt(v: unknown, min: number, max: number, fallback = min): number {
  const n = typeof v === "number" ? Math.round(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function clampSeconds(v: unknown): number {
  return clampInt(v, 0, 7200, 0);
}
