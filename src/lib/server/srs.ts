import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { BOX_INTERVALS, MAX_BOX } from "../srs";
import { addDays } from "../dates";
import { skillOf, type Exercise } from "../exercises";

export type SrsResult = { key: string; ok: boolean };

/** يحدّث بطاقات المراجعة المتباعدة حسب إجابات المستخدم */
export async function applySrsResults(
  profileId: string,
  results: SrsResult[],
  day: string,
): Promise<void> {
  if (!results.length) return;
  const cards = await db.select().from(s.srsCards).where(eq(s.srsCards.profileId, profileId));
  const map = new Map(cards.map((c) => [c.itemKey, c]));
  const fresh: (typeof s.srsCards.$inferInsert)[] = [];
  for (const r of results) {
    const c = map.get(r.key);
    if (!c) {
      if (fresh.some((f) => f.itemKey === r.key)) continue;
      fresh.push({
        profileId,
        itemKey: r.key,
        box: r.ok ? 1 : 0,
        nextReviewDay: addDays(day, r.ok ? 1 : 0),
        correct: r.ok ? 1 : 0,
        wrong: r.ok ? 0 : 1,
      });
      continue;
    }
    const box = r.ok ? Math.min(MAX_BOX, c.box + 1) : Math.max(0, c.box - 1);
    await db
      .update(s.srsCards)
      .set({
        box,
        nextReviewDay: addDays(day, r.ok ? BOX_INTERVALS[box] : 0),
        correct: c.correct + (r.ok ? 1 : 0),
        wrong: c.wrong + (r.ok ? 0 : 1),
        lastReviewedAt: new Date(),
      })
      .where(eq(s.srsCards.id, c.id));
  }
  if (fresh.length) await db.insert(s.srsCards).values(fresh).onConflictDoNothing();
}

/** ينشئ بطاقات جديدة للعناصر التي لم تُنشأ لها بطاقة بعد */
export async function ensureCards(
  profileId: string,
  keys: string[],
  day: string,
): Promise<void> {
  if (!keys.length) return;
  const cards = await db.select().from(s.srsCards).where(eq(s.srsCards.profileId, profileId));
  const have = new Set(cards.map((c) => c.itemKey));
  const missing = keys.filter((k) => !have.has(k));
  if (!missing.length) return;
  await db
    .insert(s.srsCards)
    .values(
      missing.map((key) => ({ profileId, itemKey: key, box: 1, nextReviewDay: addDays(day, 1) })),
    )
    .onConflictDoNothing();
}

const KINDS = new Set<string>([
  "choice",
  "bank",
  "type",
  "listen",
  "match",
  "fill",
  "filltype",
  "dialogue",
  "speak",
]);

/** يحوّل نتائج التمارين إلى إحصاءات مهارات */
export function skillsFromResults(
  results: { kind?: unknown; ok: boolean }[],
): Record<string, { correct: number; wrong: number }> {
  const out: Record<string, { correct: number; wrong: number }> = {};
  for (const r of results) {
    const skill = typeof r.kind === "string" && KINDS.has(r.kind) ? skillOf(r.kind as Exercise["kind"]) : "reading";
    const cur = (out[skill] ??= { correct: 0, wrong: 0 });
    if (r.ok) cur.correct += 1;
    else cur.wrong += 1;
  }
  return out;
}

/** يضيف إحصاءات المهارات (استماع، نطق، قراءة، كتابة، قواعد، مفردات، أفعال) */
export async function addSkillStats(
  profileId: string,
  stats: Record<string, { correct: number; wrong: number }>,
): Promise<void> {
  for (const [skill, v] of Object.entries(stats)) {
    if (!v.correct && !v.wrong) continue;
    const [existing] = await db
      .select()
      .from(s.skillStats)
      .where(and(eq(s.skillStats.profileId, profileId), eq(s.skillStats.skill, skill)));
    if (existing) {
      await db
        .update(s.skillStats)
        .set({
          correct: existing.correct + v.correct,
          wrong: existing.wrong + v.wrong,
          lastAt: new Date(),
        })
        .where(eq(s.skillStats.id, existing.id));
    } else {
      await db
        .insert(s.skillStats)
        .values({ profileId, skill, correct: v.correct, wrong: v.wrong })
        .onConflictDoNothing();
    }
  }
}
