import type { Lesson, Skill, Unit } from "./types";
import type { Dialogue } from "./content/dialogues";
import { answersMatch, normEs } from "./normalize";

export type ExOption = { text: string; lang: "es" | "ar"; correct: boolean };

export type Exercise =
  | {
      kind: "choice";
      key: string;
      itemKey: string;
      dir: "es2ar" | "ar2es";
      prompt: string;
      options: ExOption[];
      audio?: string;
    }
  | {
      kind: "bank";
      key: string;
      itemKey: string;
      promptAr: string;
      answer: string;
      audio: string;
      tokens: string[];
    }
  | { kind: "type"; key: string; itemKey: string; promptAr: string; answer: string; audio: string }
  | {
      kind: "listen";
      key: string;
      itemKey: string;
      audio: string;
      ar: string;
      mode: "choose" | "type";
      options: string[];
      answer: string;
    }
  | { kind: "match"; key: string; itemKeys: string[]; pairs: { es: string; ar: string }[] }
  | {
      kind: "fill";
      key: string;
      itemKey: string;
      before: string;
      after: string;
      options: string[];
      answer: string;
      ar: string;
      audio: string;
    }
  | {
      kind: "filltype";
      key: string;
      itemKey: string;
      before: string;
      after: string;
      answer: string;
      ar: string;
      audio: string;
      letters: number;
    }
  | {
      kind: "dialogue";
      key: string;
      itemKey: string;
      a: string;
      arA: string;
      options: ExOption[];
      answer: string;
      arB: string;
    }
  | { kind: "speak"; key: string; itemKey: string; target: string; ar: string };

export type Answer = {
  choice?: number;
  bank?: number[];
  text?: string;
  match?: { done: boolean; mistakes: number };
  speak?: { score: number; skipped: boolean; heard?: string };
};

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function skillOf(kind: Exercise["kind"]): Skill {
  switch (kind) {
    case "listen":
      return "listening";
    case "speak":
      return "speaking";
    case "type":
    case "bank":
    case "filltype":
      return "writing";
    case "fill":
    case "dialogue":
      return "grammar";
    default:
      return "reading";
  }
}

type PoolItem = { es: string; ar: string };

export type BuildOptions = {
  seed: number;
  speech: boolean;
  keys?: { w: string[]; p: string[]; f: string[] };
  dialogue?: Dialogue;
  extra?: number;
};

export function buildLesson(lesson: Lesson, unit: Unit, opts: BuildOptions): Exercise[] {
  const rng = mulberry32(opts.seed);
  const kp = (i: number) => opts.keys?.p[i] ?? `${lesson.id}#p${i}`;
  const kw = (i: number) => opts.keys?.w[i] ?? `${lesson.id}#w${i}`;
  const kf = (i: number) => opts.keys?.f[i] ?? `${lesson.id}#f${i}`;
  const ph = lesson.phrases.map(([es, ar], i) => ({ es, ar, key: kp(i) }));
  const siblings = unit.lessons
    .filter((l) => l.id !== lesson.id)
    .flatMap((l) => l.phrases.map(([es, ar]) => ({ es, ar })));
  const pool: PoolItem[] = [...ph.map(({ es, ar }) => ({ es, ar })), ...siblings];

  const out: Exercise[] = [];
  let n = 0;
  const uid = () => `${lesson.id}-x${n++}`;

  const distract = (correct: string, field: "es" | "ar", k: number): string[] => {
    const near = shuffle(
      pool.filter((p) => p[field] !== correct),
      rng,
    ).slice(0, 10);
    const seen = new Set([correct]);
    const res: string[] = [];
    for (const c of near) {
      if (!seen.has(c[field])) {
        seen.add(c[field]);
        res.push(c[field]);
        if (res.length === k) break;
      }
    }
    return res;
  };

  const mix = <T,>(correct: T, wrong: T[]): T[] => shuffle([correct, ...wrong], rng);

  const choice = (p: { es: string; ar: string; key: string }, dir: "es2ar" | "ar2es"): Exercise => {
    const es2ar = dir === "es2ar";
    const correct = es2ar ? p.ar : p.es;
    const wrong = distract(correct, es2ar ? "ar" : "es", 3);
    return {
      kind: "choice",
      key: uid(),
      itemKey: p.key,
      dir,
      prompt: es2ar ? p.es : p.ar,
      audio: es2ar ? p.es : undefined,
      options: mix<ExOption>(
        { text: correct, lang: es2ar ? "ar" : "es", correct: true },
        wrong.map((t) => ({ text: t, lang: es2ar ? ("ar" as const) : ("es" as const), correct: false })),
      ),
    };
  };

  const bank = (p: { es: string; ar: string; key: string }): Exercise => {
    const tokens = p.es.split(/\s+/);
    const lower = new Set(tokens.map(normEs));
    const extra = shuffle(
      Array.from(
        new Set(
          ph
            .filter((x) => x.key !== p.key)
            .flatMap((x) => x.es.split(/\s+/))
            .filter((t) => t.length >= 3 && !lower.has(normEs(t))),
        ),
      ),
      rng,
    ).slice(0, 3);
    return {
      kind: "bank",
      key: uid(),
      itemKey: p.key,
      promptAr: p.ar,
      answer: p.es,
      audio: p.es,
      tokens: shuffle([...tokens, ...extra], rng),
    };
  };

  // 1) مطابقة الكلمات
  const words = lesson.words.map(([es, ar], i) => ({ es, ar, key: kw(i) }));
  if (words.length >= 4) {
    const sel = shuffle(words, rng).slice(0, Math.min(5, words.length));
    out.push({
      kind: "match",
      key: uid(),
      itemKeys: sel.map((w) => w.key),
      pairs: sel.map((w) => ({ es: w.es, ar: w.ar })),
    });
  }

  const order = shuffle(ph, rng);
  const take = () => order.shift() ?? ph[Math.floor(rng() * ph.length)];

  // 2) اختيار: إسباني ← عربي
  for (let i = 0; i < 2; i++) out.push(choice(take(), "es2ar"));

  // 3) استماع واختيار
  {
    const p = take();
    out.push({
      kind: "listen",
      key: uid(),
      itemKey: p.key,
      audio: p.es,
      ar: p.ar,
      mode: "choose",
      options: mix(p.es, distract(p.es, "es", 3)),
      answer: p.es,
    });
  }

  // 4) اختيار: عربي ← إسباني
  for (let i = 0; i < 2; i++) out.push(choice(take(), "ar2es"));

  // 5) حوار: اختر الرد المناسب
  if (opts.dialogue) {
    const d = opts.dialogue;
    out.push({
      kind: "dialogue",
      key: uid(),
      itemKey: ph[0]?.key ?? "",
      a: d.a,
      arA: d.arA,
      answer: d.b,
      arB: d.arB,
      options: mix<ExOption>(
        { text: d.b, lang: "es", correct: true },
        d.wrong.map((t) => ({ text: t, lang: "es" as const, correct: false })),
      ),
    });
  }

  // 6) إكمال الفراغ + ترتيب الكلمات
  const fills = shuffle(lesson.fills, rng).slice(0, 2);
  fills.forEach((f, i) => {
    const [before, after] = f.q.split("___");
    const idx = lesson.fills.indexOf(f);
    out.push({
      kind: "fill",
      key: uid(),
      itemKey: kf(idx),
      before: before ?? "",
      after: after ?? "",
      options: shuffle(f.o, rng),
      answer: f.a,
      ar: f.ar,
      audio: f.q.replace("___", f.a),
    });
    if (i === 0) out.push(bank(take()));
  });

  // 7) إكمال الفراغ بالكتابة
  const typed = fills[1] ?? fills[0];
  if (typed) {
    const idx = lesson.fills.indexOf(typed);
    const [before, after] = typed.q.split("___");
    out.push({
      kind: "filltype",
      key: uid(),
      itemKey: kf(idx),
      before: before ?? "",
      after: after ?? "",
      answer: typed.a,
      ar: typed.ar,
      audio: typed.q.replace("___", typed.a),
      letters: typed.a.length,
    });
  }

  // 8) استماع وكتابة
  {
    const p = take();
    out.push({
      kind: "listen",
      key: uid(),
      itemKey: p.key,
      audio: p.es,
      ar: p.ar,
      mode: "type",
      options: [],
      answer: p.es,
    });
  }

  // 9) ترتيب الكلمات
  out.push(bank(take()));

  // 10) أسئلة إضافية (اختبارات الوحدات)
  for (let i = 0; i < (opts.extra ?? 0); i++) out.push(choice(take(), i % 2 === 0 ? "es2ar" : "ar2es"));

  // 11) كتابة
  {
    const p = take();
    out.push({ kind: "type", key: uid(), itemKey: p.key, promptAr: p.ar, answer: p.es, audio: p.es });
  }

  // 12) نطق
  if (opts.speech) {
    const p = take();
    out.push({ kind: "speak", key: uid(), itemKey: p.key, target: p.es, ar: p.ar });
  }

  return out;
}

export function isAnswered(ex: Exercise, a: Answer): boolean {
  switch (ex.kind) {
    case "choice":
    case "fill":
    case "dialogue":
      return typeof a.choice === "number";
    case "bank":
      return (a.bank?.length ?? 0) > 0;
    case "type":
    case "filltype":
      return (a.text ?? "").trim().length > 0;
    case "listen":
      return ex.mode === "choose" ? typeof a.choice === "number" : (a.text ?? "").trim().length > 0;
    case "match":
      return !!a.match?.done;
    case "speak":
      return !!a.speak;
  }
}

export function expectedText(ex: Exercise): string {
  switch (ex.kind) {
    case "choice":
      return ex.options.find((o) => o.correct)?.text ?? "";
    case "bank":
    case "type":
    case "listen":
    case "dialogue":
      return ex.answer;
    case "match":
      return "";
    case "fill":
    case "filltype":
      return ex.audio;
    case "speak":
      return ex.target;
  }
}

export function evaluate(ex: Exercise, a: Answer): boolean {
  switch (ex.kind) {
    case "choice":
    case "dialogue":
      return !!ex.options[a.choice ?? -1]?.correct;
    case "fill":
      return ex.options[a.choice ?? -1] === ex.answer;
    case "bank": {
      const picked = (a.bank ?? []).map((i) => ex.tokens[i]).join(" ");
      return answersMatch(picked, ex.answer);
    }
    case "type":
    case "filltype":
      return answersMatch(a.text ?? "", ex.answer);
    case "listen":
      return ex.mode === "choose"
        ? ex.options[a.choice ?? -1] === ex.answer
        : answersMatch(a.text ?? "", ex.answer);
    case "match":
      return (a.match?.mistakes ?? 0) === 0;
    case "speak":
      return !!a.speak && (a.speak.skipped || a.speak.score >= 0.7);
  }
}
