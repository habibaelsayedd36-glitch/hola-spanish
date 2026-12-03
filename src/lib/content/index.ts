import type { Fill, ItemInfo, Lesson, Phrase, Unit, Word } from "../types";
import { UNITS_A } from "./units-a";
import { UNITS_B } from "./units-b";
import { UNITS_C } from "./units-c";
import { GRAMMAR_A } from "./grammar-a";
import { GRAMMAR_B } from "./grammar-b";
import { GRAMMAR_C } from "./grammar-c";
import { GRAMMAR_D } from "./grammar-d";
import type { GrammarTopic } from "./grammar-types";

export const UNITS: Unit[] = [...UNITS_A, ...UNITS_B, ...UNITS_C];
export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(
  LESSONS.map((l) => [l.id, l]),
);
export const UNIT_OF_LESSON: Record<string, Unit> = Object.fromEntries(
  UNITS.flatMap((u) => u.lessons.map((l) => [l.id, u] as const)),
);
export const UNIT_INDEX: Record<string, number> = Object.fromEntries(
  UNITS.map((u, i) => [u.id, i]),
);
export const UNIT_BY_ID: Record<string, Unit> = Object.fromEntries(UNITS.map((u) => [u.id, u]));

export const GRAMMAR: GrammarTopic[] = [...GRAMMAR_A, ...GRAMMAR_B, ...GRAMMAR_C, ...GRAMMAR_D];
export const GRAMMAR_BY_ID: Record<string, GrammarTopic> = Object.fromEntries(
  GRAMMAR.map((g) => [g.id, g]),
);

/** الدرس ← موضوع القواعد المرتبط به */
export const LESSON_GRAMMAR: Record<string, string> = {
  "u1-l2": "ser-estar",
  "u1-l3": "gender",
  "u1-l4": "questions",
  "u2-l1": "possessives",
  "u2-l2": "gustar",
  "u2-l3": "infinitive",
  "u2-l4": "numbers-time",
  "u3-l1": "hay-esta",
  "u3-l2": "irregular-present",
  "u3-l3": "demonstratives",
  "u3-l4": "numbers-time",
  "u4-l1": "irregular-present",
  "u4-l2": "numbers-time",
  "u4-l3": "futuro",
  "u4-l4": "gustar",
  "u5-l1": "reflexive",
  "u5-l2": "present-regular",
  "u5-l3": "gustar",
  "u5-l4": "conjunctions",
  "u6-l1": "perfecto",
  "u6-l2": "indefinido",
  "u6-l3": "imperfecto",
  "u6-l4": "past-contrast",
  "u7-l1": "futuro",
  "u7-l2": "condicional",
  "u7-l3": "por-para",
  "u7-l4": "subjuntivo",
  "u8-l1": "imperatives",
  "u8-l2": "condicional",
  "u8-l3": "object-pronouns",
  "u8-l4": "relatives",
  "u9-l1": "pluscuamperfecto",
  "u9-l2": "future-perfect",
  "u9-l3": "conditional-perfect",
  "u9-l4": "subjuntivo",
  "u10-l1": "passive",
  "u10-l2": "reported-speech",
  "u10-l3": "idioms",
  "u10-l4": "false-friends",
};

export const GRAMMAR_LESSONS: Record<string, string[]> = {};
for (const [lessonId, topicId] of Object.entries(LESSON_GRAMMAR)) {
  (GRAMMAR_LESSONS[topicId] ??= []).push(lessonId);
}

/** نسبة النجاح المطلوبة في اختبار الوحدة */
export const EXAM_PASS_MARK = 80;

export const CEFR_LEVELS: { level: string; label: string; units: string[] }[] = [
  { level: "A1", label: "مبتدئ", units: ["u1", "u2"] },
  { level: "A2", label: "مبتدئ متقدم", units: ["u3", "u4", "u5", "u6"] },
  { level: "B1", label: "متوسط", units: ["u7", "u8", "u9"] },
  { level: "B2", label: "فوق المتوسط", units: ["u10"] },
];

function buildItems(): Record<string, ItemInfo> {
  const out: Record<string, ItemInfo> = {};
  UNITS.forEach((u, unitIndex) => {
    for (const l of u.lessons) {
      l.words.forEach(([es, ar, gender, note], i) => {
        const key = `${l.id}#w${i}`;
        out[key] = { key, es, ar, gender, note, lessonId: l.id, lessonTitle: l.title, unitIndex, kind: "w" };
      });
      l.phrases.forEach(([es, ar], i) => {
        const key = `${l.id}#p${i}`;
        out[key] = { key, es, ar, lessonId: l.id, lessonTitle: l.title, unitIndex, kind: "p" };
      });
      l.fills.forEach((f, i) => {
        const key = `${l.id}#f${i}`;
        out[key] = {
          key,
          es: f.q.replace("___", f.a),
          ar: f.ar,
          lessonId: l.id,
          lessonTitle: l.title,
          unitIndex,
          kind: "f",
        };
      });
    }
  });
  return out;
}

export const ITEM_BY_KEY: Record<string, ItemInfo> = buildItems();

export function lessonItemKeys(lesson: Lesson): string[] {
  return [
    ...lesson.words.map((_, i) => `${lesson.id}#w${i}`),
    ...lesson.phrases.map((_, i) => `${lesson.id}#p${i}`),
  ];
}

export function isUnitDone(unit: Unit, lessons: Record<string, unknown>): boolean {
  return unit.lessons.every((l) => lessons[l.id]);
}

export function isUnitUnlocked(
  index: number,
  lessons: Record<string, unknown>,
  placementLevel: number,
): boolean {
  if (index === 0) return true;
  if (index < placementLevel) return true;
  return isUnitDone(UNITS[index - 1], lessons);
}

/** يبني «درساً افتراضياً» لاختبار الوحدة من كل دروسها مع حفظ مفاتيح العناصر الأصلية */
export function buildExamLesson(unit: Unit): {
  lesson: Lesson;
  keys: { w: string[]; p: string[]; f: string[] };
} {
  const words: Word[] = [];
  const phrases: Phrase[] = [];
  const fills: Fill[] = [];
  const keys = { w: [] as string[], p: [] as string[], f: [] as string[] };
  const maxPh = Math.max(0, ...unit.lessons.map((l) => l.phrases.length));
  for (let i = 0; i < maxPh; i++) {
    for (const l of unit.lessons) {
      const ph = l.phrases[i];
      if (ph) {
        keys.p.push(`${l.id}#p${i}`);
        phrases.push(ph);
      }
    }
  }
  for (const l of unit.lessons) {
    l.words.forEach((w, i) => {
      keys.w.push(`${l.id}#w${i}`);
      words.push(w);
    });
    l.fills.forEach((f, i) => {
      keys.f.push(`${l.id}#f${i}`);
      fills.push(f);
    });
  }
  const lesson: Lesson = {
    id: `${unit.id}-exam`,
    title: `اختبار الوحدة: ${unit.title}`,
    icon: "🏆",
    words,
    phrases,
    fills,
    tip: { title: "", body: "" },
  };
  return { lesson, keys };
}
