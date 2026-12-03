import { GRAMMAR_BY_ID, ITEM_BY_KEY } from "./content";
import { PRONOUNS, TENSE_BY_ID, VERBS, conjugate, type Tense } from "./content/verbs";
import { normAr, normEs } from "./normalize";
import { dateInSpanish, numberToSpanish, timeInSpanish } from "./spanish";

export type AssistantItem = { es: string; ar: string; note?: string };
export type AssistantAnswer = {
  text: string;
  items?: AssistantItem[];
  table?: { title: string; headers: string[]; rows: string[][] };
  topicId?: string;
  suggestions: string[];
};

const HAS_AR = /[\u0600-\u06FF]/;
const HAS_LATIN = /[a-zA-Záéíóúñü]/;

const DEFAULT_SUGGESTIONS = [
  "كيف أقول «شكراً»؟",
  "ما الفرق بين ser و estar؟",
  "صرّف فعل hablar في الماضي",
  "ما معنى «embarazada»؟",
  "كم الساعة بالإسبانية؟",
  "كيف أقول 2026؟",
];

const TENSE_KEYWORDS: [RegExp, Tense][] = [
  [/ماضي قريب|قريب/, "perfecto"],
  [/ماضي مستمر|مستمر|كنت/, "imperfecto"],
  [/ماضي/, "indefinido"],
  [/مستقبل|غدا/, "futuro"],
  [/شرط/, "condicional"],
  [/تمني|سبخونتيفو|subjuntivo/, "subjuntivo"],
  [/مضارع|حاضر/, "presente"],
];

const GRAMMAR_KEYWORDS: [string, string][] = (
  [
    ["الماضي التام", "pluscuamperfecto"],
    ["المستقبل التام", "future-perfect"],
    ["الشرط التام", "conditional-perfect"],
    ["الماضي القريب", "perfecto"],
    ["الماضي البسيط", "indefinido"],
    ["الماضي المستمر", "imperfecto"],
    ["ازمنه الماضي", "past-contrast"],
    ["ضمائر المفعول", "object-pronouns"],
    ["ضمائر الوصل", "relatives"],
    ["المذكر والمؤنث", "gender"],
    ["المؤنث", "gender"],
    ["غير المنتظمه", "irregular-present"],
    ["الانعكاسيه", "reflexive"],
    ["حروف الجر", "prepositions"],
    ["الكلام غير المباشر", "reported-speech"],
    ["غير المباشر", "reported-speech"],
    ["تعابير اصطلاحيه", "idioms"],
    ["اصطلاحيه", "idioms"],
    ["اخطاء شائعه", "false-friends"],
    ["اخطاء", "false-friends"],
    ["المبني للمجهول", "passive"],
    ["المجهول", "passive"],
    ["ادوات العطف", "conjunctions"],
    ["العطف", "conjunctions"],
    ["الصفات", "adjectives"],
    ["الملكيه", "possessives"],
    ["الاشاره", "demonstratives"],
    ["الاسئله", "questions"],
    ["النفي", "negation"],
    ["الارقام", "numbers-time"],
    ["الوقت", "numbers-time"],
    ["المضارع", "present-regular"],
    ["الجذر", "stem-changing"],
    ["المصدر", "infinitive"],
    ["الامر", "imperatives"],
    ["المستقبل", "futuro"],
    ["الشرط", "condicional"],
    ["التمني", "subjuntivo"],
    ["ser و estar", "ser-estar"],
    ["ser y estar", "ser-estar"],
    ["ser estar", "ser-estar"],
    ["por و para", "por-para"],
    ["por y para", "por-para"],
    ["por para", "por-para"],
    ["hay", "hay-esta"],
    ["gustar", "gustar"],
    ["subjuntivo", "subjuntivo"],
    ["embarazada", "false-friends"],
  ] as [string, string][]
).sort((a, b) => b[0].length - a[0].length);

const stripAl = (s: string) => (s.startsWith("ال") ? s.slice(2) : s);

function searchItems(term: string, by: "ar" | "es"): AssistantItem[] {
  const t = by === "ar" ? normAr(term) : normEs(term);
  if (!t) return [];
  const all = Object.values(ITEM_BY_KEY).filter((i) => i.kind !== "f");
  const key = (i: { es: string; ar: string }) => (by === "ar" ? normAr(i.ar) : normEs(i.es));
  const verbs: AssistantItem[] =
    by === "es"
      ? VERBS.filter((v) => normEs(v.inf) === t).map((v) => ({ es: v.inf, ar: v.ar, note: "فعل" }))
      : VERBS.filter((v) => normAr(v.ar).includes(t)).map((v) => ({ es: v.inf, ar: v.ar, note: "فعل" }));
  const exact = all.filter((i) => key(i) === t || stripAl(key(i)) === stripAl(t));
  const partial = all.filter(
    (i) => (key(i).includes(t) || stripAl(key(i)).includes(stripAl(t))) && !exact.includes(i),
  );
  return [...exact, ...verbs, ...partial].slice(0, 5);
}

function plain(text: string): string {
  return text.replace(/\*\*/g, "");
}

export function askAssistant(question: string): AssistantAnswer {
  const raw = question.trim();
  const n = normEs(raw);
  const ar = normAr(raw);
  const now = new Date();

  // ١) الوقت والتاريخ
  if (/كم الساعه|الساعه الان|الوقت/.test(ar)) {
    return {
      text: "الوقت الآن بالإسبانية:",
      items: [{ es: timeInSpanish(now), ar: "الوقت الآن" }],
      suggestions: ["ما تاريخ اليوم؟", "كيف أقول «صباح الخير»؟", "صرّف فعل ser في المضارع"],
    };
  }
  if (/تاريخ|اي يوم|ما هو اليوم|النهارده/.test(ar)) {
    return {
      text: "تاريخ اليوم بالإسبانية:",
      items: [{ es: dateInSpanish(now), ar: "تاريخ اليوم" }],
      suggestions: ["كم الساعة بالإسبانية؟", "كيف أقول «غداً»؟", "ما معنى «ayer»؟"],
    };
  }

  // ٢) الأعداد
  const digits = raw.match(/\d{1,4}/);
  if (digits && (/(عدد|رقم|كيف اقول|ما هو|كم)/.test(ar) || !HAS_AR.test(raw))) {
    const value = Number(digits[0]);
    const word = numberToSpanish(value);
    return {
      text: `العدد ${value} بالإسبانية: ${word}`,
      items: [{ es: word, ar: String(value) }],
      suggestions: ["كيف أقول 100؟", "كيف أقول 2026؟", "ما معنى «cincuenta»؟"],
    };
  }

  // ٣) تصريف الأفعال
  const verb = VERBS.find((v) => new RegExp(`\\b${v.inf}\\b`).test(n));
  const tense = TENSE_KEYWORDS.find(([re]) => re.test(ar))?.[1];
  if (verb && (tense || /صرف|تصريف|فعل/.test(ar))) {
    const t = tense ?? "presente";
    const forms = conjugate(verb, t);
    const info = TENSE_BY_ID[t];
    return {
      text: `تصريف فعل ${verb.inf} (${verb.ar}) في ${info.ar} (${info.es}):`,
      table: {
        title: `${verb.inf} — ${info.es}`,
        headers: ["الضمير", "التصريف"],
        rows: PRONOUNS.map((p, i) => [p.es, forms[i]]),
      },
      items: [{ es: verb.ex[0], ar: verb.ex[1] }, ...(verb.note ? [{ es: verb.inf, ar: verb.note }] : [])],
      suggestions: ["صرّفه في المستقبل", "صرّف فعل tener في الماضي", "ما الفرق بين ser و estar؟"],
    };
  }

  // ٤) الترجمة
  const instruction = raw.match(/^(?:كيف\s*أ?قول|كيف\s*تقول|ما\s*معنى|ما\s*هو\s*معنى|ماذا\s*تعني|ترجم|ترجمة|معنى|يعني|تعني)\s*(.+)$/);
  let term = instruction ? instruction[1] : "";
  term = term.replace(/[«»"“”؟?!.،,]/g, " ").replace(/\s+/g, " ").trim();
  const onlyAr = HAS_AR.test(raw) && !HAS_LATIN.test(raw);
  const onlyEs = HAS_LATIN.test(raw) && !HAS_AR.test(raw);
  if (!term && onlyAr && raw.split(/\s+/).length <= 4) term = raw.replace(/[«»"؟?!.]/g, " ").trim();
  if (!term && onlyEs && raw.split(/\s+/).length <= 5) term = raw;
  let notFound: AssistantAnswer | null = null;
  if (term) {
    const by: "ar" | "es" = HAS_AR.test(term) ? "ar" : "es";
    const items = searchItems(term, by);
    if (items.length) {
      return {
        text: by === "ar" ? `«${term}» بالإسبانية:` : `معنى «${term}»:`,
        items,
        suggestions: ["كيف أقول «من فضلك»؟", "ما معنى «gracias»؟", "كيف أقول «أريد»؟"],
      };
    }
    notFound = {
      text: `لم أجد «${term}» في قاموس المنهج. جرّب كلمة أخرى، أو افتح القاموس للبحث فيها.`,
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  // ٥) القواعد
  for (const [kw, id] of GRAMMAR_KEYWORDS) {
    if (ar.includes(normAr(kw)) || n.includes(normEs(kw))) {
      const g = GRAMMAR_BY_ID[id];
      if (!g) continue;
      return {
        text: `📐 ${g.title}: ${g.summary} ${plain(g.body[0])}`,
        items: g.examples.slice(0, 3),
        topicId: g.id,
        suggestions: ["افتح الشرح الكامل", "ما معنى «por»؟", "صرّف فعل estar في المضارع"],
      };
    }
  }

  // ٦) افتراضي
  if (notFound) return notFound;
  return {
    text: "يمكنني مساعدتك في: ترجمة كلمة أو جملة، شرح قاعدة، تصريف فعل، نطق الأعداد، والوقت والتاريخ. اكتب سؤالك بالعربية أو بالإسبانية.",
    suggestions: DEFAULT_SUGGESTIONS,
  };
}
