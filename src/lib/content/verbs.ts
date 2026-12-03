import type { Phrase } from "../types";

export type Tense =
  | "presente"
  | "perfecto"
  | "indefinido"
  | "imperfecto"
  | "futuro"
  | "condicional"
  | "subjuntivo";

export const TENSES: { id: Tense; ar: string; es: string }[] = [
  { id: "presente", ar: "المضارع", es: "presente" },
  { id: "perfecto", ar: "الماضي القريب", es: "pretérito perfecto" },
  { id: "indefinido", ar: "الماضي البسيط", es: "pretérito indefinido" },
  { id: "imperfecto", ar: "الماضي المستمر", es: "imperfecto" },
  { id: "futuro", ar: "المستقبل", es: "futuro simple" },
  { id: "condicional", ar: "الشرط", es: "condicional" },
  { id: "subjuntivo", ar: "التمني", es: "subjuntivo presente" },
];

export const TENSE_BY_ID = Object.fromEntries(TENSES.map((t) => [t.id, t])) as Record<
  Tense,
  (typeof TENSES)[number]
>;

export const PRONOUNS: { es: string; ar: string }[] = [
  { es: "yo", ar: "أنا" },
  { es: "tú", ar: "أنتَ / أنتِ" },
  { es: "él / ella / usted", ar: "هو / هي / حضرتك" },
  { es: "nosotros/as", ar: "نحن" },
  { es: "vosotros/as", ar: "أنتم" },
  { es: "ellos / ellas / ustedes", ar: "هم / هنّ / حضراتكم" },
];

export type VerbTag = "regular" | "stem" | "irregular";

export type Verb = {
  inf: string;
  ar: string;
  kind: "ar" | "er" | "ir";
  tag: VerbTag;
  boot?: "e>ie" | "o>ue" | "e>i" | "u>ue";
  presente?: string[];
  subjuntivo?: string[];
  indefinido?: string[];
  imperfecto?: string[];
  futuro?: string;
  participio?: string;
  note?: string;
  ex: Phrase;
};

const END: Record<string, Record<"ar" | "er" | "ir", string[]>> = {
  presente: {
    ar: ["o", "as", "a", "amos", "áis", "an"],
    er: ["o", "es", "e", "emos", "éis", "en"],
    ir: ["o", "es", "e", "imos", "ís", "en"],
  },
  indefinido: {
    ar: ["é", "aste", "ó", "amos", "asteis", "aron"],
    er: ["í", "iste", "ió", "imos", "isteis", "ieron"],
    ir: ["í", "iste", "ió", "imos", "isteis", "ieron"],
  },
  imperfecto: {
    ar: ["aba", "abas", "aba", "ábamos", "abais", "aban"],
    er: ["ía", "ías", "ía", "íamos", "íais", "ían"],
    ir: ["ía", "ías", "ía", "íamos", "íais", "ían"],
  },
  subjuntivo: {
    ar: ["e", "es", "e", "emos", "éis", "en"],
    er: ["a", "as", "a", "amos", "áis", "an"],
    ir: ["a", "as", "a", "amos", "áis", "an"],
  },
};
const FUT = ["é", "ás", "á", "emos", "éis", "án"];
const COND = ["ía", "ías", "ía", "íamos", "íais", "ían"];
const HABER = ["he", "has", "ha", "hemos", "habéis", "han"];

function applyBoot(stem: string, boot?: Verb["boot"]): string {
  if (!boot) return stem;
  const [from, to] = boot.split(">");
  const i = stem.lastIndexOf(from);
  return i < 0 ? stem : stem.slice(0, i) + to + stem.slice(i + 1);
}

/** يجمع الجذر بالنهاية مع مراعاة قواعد الإملاء الإسبانية حسب نهاية المصدر */
function join(v: Verb, stem: string, ending: string): string {
  const e = ending[0].normalize("NFD")[0];
  if (e === "e" || e === "i") {
    if (v.inf.endsWith("gar")) return `${stem}u${ending}`;
    if (v.inf.endsWith("car")) return `${stem.slice(0, -1)}qu${ending}`;
    if (v.inf.endsWith("zar")) return `${stem.slice(0, -1)}c${ending}`;
  }
  if ((e === "o" || e === "a") && v.inf.endsWith("guir")) return `${stem.slice(0, -1)}${ending}`;
  return stem + ending;
}

export function conjugate(v: Verb, tense: Tense): string[] {
  const stem = v.inf.slice(0, -2);
  switch (tense) {
    case "presente": {
      if (v.presente) return v.presente;
      const b = applyBoot(stem, v.boot);
      return END.presente[v.kind].map((e, i) => join(v, i === 3 || i === 4 ? stem : b, e));
    }
    case "subjuntivo": {
      if (v.subjuntivo) return v.subjuntivo;
      const b = applyBoot(stem, v.boot);
      const keep = v.kind !== "ir" && !!v.boot;
      return END.subjuntivo[v.kind].map((e, i) =>
        join(v, keep && (i === 3 || i === 4) ? stem : b, e),
      );
    }
    case "indefinido":
      return v.indefinido ?? END.indefinido[v.kind].map((e) => join(v, stem, e));
    case "imperfecto":
      return v.imperfecto ?? END.imperfecto[v.kind].map((e) => join(v, stem, e));
    case "futuro":
      return FUT.map((e) => (v.futuro ?? v.inf) + e);
    case "condicional":
      return COND.map((e) => (v.futuro ?? v.inf) + e);
    case "perfecto": {
      const p = v.participio ?? stem + (v.kind === "ar" ? "ado" : "ido");
      return HABER.map((h) => `${h} ${p}`);
    }
  }
}

const FUI = ["fui", "fuiste", "fue", "fuimos", "fuisteis", "fueron"];

export const VERBS: Verb[] = [
  // ── منتظمة ──
  { inf: "hablar", ar: "يتحدث", kind: "ar", tag: "regular", ex: ["Hablo español.", "أنا أتحدث الإسبانية."] },
  { inf: "trabajar", ar: "يعمل", kind: "ar", tag: "regular", ex: ["Trabajo en una empresa.", "أعمل في شركة."] },
  { inf: "estudiar", ar: "يدرس", kind: "ar", tag: "regular", ex: ["Estudio por la tarde.", "أدرس بعد الظهر."] },
  { inf: "viajar", ar: "يسافر", kind: "ar", tag: "regular", ex: ["Voy a viajar a España.", "سوف أسافر إلى إسبانيا."] },
  { inf: "comprar", ar: "يشتري", kind: "ar", tag: "regular", ex: ["Quiero comprar pan.", "أريد شراء خبز."] },
  { inf: "cocinar", ar: "يطبخ", kind: "ar", tag: "regular", ex: ["¿Puedes cocinar hoy?", "هل تستطيع الطبخ اليوم؟"] },
  { inf: "necesitar", ar: "يحتاج", kind: "ar", tag: "regular", ex: ["Necesito ayuda.", "أحتاج مساعدة."] },
  { inf: "terminar", ar: "ينهي", kind: "ar", tag: "regular", ex: ["Termino de trabajar a las seis.", "أنتهي من العمل الساعة السادسة."] },
  { inf: "ayudar", ar: "يساعد", kind: "ar", tag: "regular", ex: ["¿Me puedes ayudar?", "هل يمكنك مساعدتي؟"] },
  { inf: "visitar", ar: "يزور", kind: "ar", tag: "regular", ex: ["Vamos a visitar Madrid.", "سوف نزور مدريد."] },
  { inf: "bailar", ar: "يرقص", kind: "ar", tag: "regular", ex: ["¿Te gusta bailar?", "هل تحب الرقص؟"] },
  { inf: "nadar", ar: "يسبح", kind: "ar", tag: "regular", ex: ["Nado en el mar.", "أسبح في البحر."] },
  {
    inf: "llegar",
    ar: "يصل",
    kind: "ar",
    tag: "regular",
    note: "في الماضي البسيط: llegué (وصلتُ) للحفاظ على نطق حرف g.",
    ex: ["Llegamos a Barcelona a las once.", "وصلنا إلى برشلونة الساعة الحادية عشرة."],
  },
  { inf: "comer", ar: "يأكل", kind: "er", tag: "regular", ex: ["Quiero comer.", "أريد أن آكل."] },
  { inf: "beber", ar: "يشرب", kind: "er", tag: "regular", ex: ["Yo bebo agua.", "أنا أشرب الماء."] },
  { inf: "aprender", ar: "يتعلم", kind: "er", tag: "regular", ex: ["Aprendo español.", "أتعلم الإسبانية."] },
  {
    inf: "leer",
    ar: "يقرأ",
    kind: "er",
    tag: "regular",
    indefinido: ["leí", "leíste", "leyó", "leímos", "leísteis", "leyeron"],
    participio: "leído",
    ex: ["Leo un libro.", "أقرأ كتاباً."],
  },
  { inf: "vivir", ar: "يعيش", kind: "ir", tag: "regular", ex: ["Vivo en Madrid.", "أعيش في مدريد."] },
  {
    inf: "escribir",
    ar: "يكتب",
    kind: "ir",
    tag: "regular",
    participio: "escrito",
    ex: ["Escribo una carta.", "أكتب رسالة."],
  },
  {
    inf: "abrir",
    ar: "يفتح",
    kind: "ir",
    tag: "regular",
    participio: "abierto",
    ex: ["Abro la puerta.", "أفتح الباب."],
  },

  // ── تغيير الجذر ──
  {
    inf: "querer",
    ar: "يريد",
    kind: "er",
    tag: "stem",
    boot: "e>ie",
    subjuntivo: ["quiera", "quieras", "quiera", "queramos", "queráis", "quieran"],
    indefinido: ["quise", "quisiste", "quiso", "quisimos", "quisisteis", "quisieron"],
    note: "e ← ie: quiero, quieres, quiere، لكن queremos و queréis.",
    ex: ["Quiero un café, por favor.", "أريد قهوة، من فضلك."],
  },
  { inf: "pensar", ar: "يفكر", kind: "ar", tag: "stem", boot: "e>ie", ex: ["Pienso en ti.", "أفكر فيك."] },
  { inf: "cerrar", ar: "يغلق", kind: "ar", tag: "stem", boot: "e>ie", ex: ["Cierro la ventana.", "أغلق النافذة."] },
  {
    inf: "empezar",
    ar: "يبدأ",
    kind: "ar",
    tag: "stem",
    boot: "e>ie",
    note: "في الماضي البسيط: empecé (بدأتُ) للحفاظ على نطق حرف z.",
    ex: ["La clase empieza a las nueve.", "الدرس يبدأ الساعة التاسعة."],
  },
  { inf: "jugar", ar: "يلعب", kind: "ar", tag: "stem", boot: "u>ue", ex: ["Juego al fútbol.", "ألعب كرة القدم."] },
  { inf: "encontrar", ar: "يجد", kind: "ar", tag: "stem", boot: "o>ue", ex: ["Encuentro mi maleta.", "أجد حقيبتي."] },
  {
    inf: "volver",
    ar: "يعود",
    kind: "er",
    tag: "stem",
    boot: "o>ue",
    participio: "vuelto",
    ex: ["Vuelvo a casa.", "أعود إلى البيت."],
  },
  {
    inf: "poder",
    ar: "يستطيع",
    kind: "er",
    tag: "stem",
    boot: "o>ue",
    indefinido: ["pude", "pudiste", "pudo", "pudimos", "pudisteis", "pudieron"],
    futuro: "podr",
    note: "o ← ue: puedo, puedes, puede، لكن podemos. وفي المستقبل: podré.",
    ex: ["¿Puedes cocinar hoy?", "هل تستطيع الطبخ اليوم؟"],
  },
  {
    inf: "dormir",
    ar: "ينام",
    kind: "ir",
    tag: "stem",
    boot: "o>ue",
    subjuntivo: ["duerma", "duermas", "duerma", "durmamos", "durmáis", "duerman"],
    indefinido: ["dormí", "dormiste", "durmió", "dormimos", "dormisteis", "durmieron"],
    ex: ["Duermo ocho horas.", "أنام ثماني ساعات."],
  },
  {
    inf: "pedir",
    ar: "يطلب",
    kind: "ir",
    tag: "stem",
    boot: "e>i",
    indefinido: ["pedí", "pediste", "pidió", "pedimos", "pedisteis", "pidieron"],
    ex: ["Pido una ensalada.", "أطلب سلطة."],
  },
  {
    inf: "seguir",
    ar: "يتبع / يكمل",
    kind: "ir",
    tag: "stem",
    boot: "e>i",
    indefinido: ["seguí", "seguiste", "siguió", "seguimos", "seguisteis", "siguieron"],
    ex: ["Sigue todo recto.", "كمّل مباشرة."],
  },
  {
    inf: "perder",
    ar: "يضيع / يخسر",
    kind: "er",
    tag: "stem",
    boot: "e>ie",
    indefinido: ["perdí", "perdiste", "perdió", "perdimos", "perdisteis", "perdieron"],
    ex: ["Perdí mi maleta.", "أضعت حقيبتي."],
  },
  {
    inf: "preferir",
    ar: "يفضّل",
    kind: "ir",
    tag: "stem",
    boot: "e>ie",
    subjuntivo: ["prefiera", "prefieras", "prefiera", "prefiramos", "prefiráis", "prefieran"],
    indefinido: ["preferí", "preferiste", "prefirió", "preferimos", "preferisteis", "prefirieron"],
    ex: ["Prefiero leer libros.", "أفضّل قراءة الكتب."],
  },
  {
    inf: "sentir",
    ar: "يشعر",
    kind: "ir",
    tag: "stem",
    boot: "e>ie",
    subjuntivo: ["sienta", "sientas", "sienta", "sintamos", "sintáis", "sientan"],
    indefinido: ["sentí", "sentiste", "sintió", "sentimos", "sentisteis", "sintieron"],
    ex: ["Me siento bien.", "أشعر أنني بخير."],
  },

  // ── غير منتظمة ──
  {
    inf: "ser",
    ar: "يكون",
    kind: "er",
    tag: "irregular",
    presente: ["soy", "eres", "es", "somos", "sois", "son"],
    subjuntivo: ["sea", "seas", "sea", "seamos", "seáis", "sean"],
    indefinido: FUI,
    imperfecto: ["era", "eras", "era", "éramos", "erais", "eran"],
    participio: "sido",
    note: "فعل غير منتظم تماماً، ويشترك مع ir في الماضي البسيط (fui).",
    ex: ["Yo soy estudiante.", "أنا طالب."],
  },
  {
    inf: "estar",
    ar: "يكون (حالة/مكان)",
    kind: "ar",
    tag: "irregular",
    presente: ["estoy", "estás", "está", "estamos", "estáis", "están"],
    subjuntivo: ["esté", "estés", "esté", "estemos", "estéis", "estén"],
    indefinido: ["estuve", "estuviste", "estuvo", "estuvimos", "estuvisteis", "estuvieron"],
    participio: "estado",
    ex: ["Estoy muy bien.", "أنا بخير جداً."],
  },
  {
    inf: "ir",
    ar: "يذهب",
    kind: "ir",
    tag: "irregular",
    presente: ["voy", "vas", "va", "vamos", "vais", "van"],
    subjuntivo: ["vaya", "vayas", "vaya", "vayamos", "vayáis", "vayan"],
    indefinido: FUI,
    imperfecto: ["iba", "ibas", "iba", "íbamos", "ibais", "iban"],
    participio: "ido",
    note: "ir a + مصدر = المستقبل القريب: Voy a viajar.",
    ex: ["Voy a la estación.", "أنا ذاهب إلى المحطة."],
  },
  {
    inf: "haber",
    ar: "يكون قد",
    kind: "er",
    tag: "irregular",
    presente: ["he", "has", "ha", "hemos", "habéis", "han"],
    subjuntivo: ["haya", "hayas", "haya", "hayamos", "hayáis", "hayan"],
    indefinido: ["hube", "hubiste", "hubo", "hubimos", "hubisteis", "hubieron"],
    futuro: "habr",
    participio: "habido",
    note: "يُستخدم مع اسم المفعول لتكوين الماضي القريب. و hay = «يوجد».",
    ex: ["He comido paella.", "لقد أكلت باييا."],
  },
  {
    inf: "tener",
    ar: "يملك",
    kind: "er",
    tag: "irregular",
    presente: ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"],
    subjuntivo: ["tenga", "tengas", "tenga", "tengamos", "tengáis", "tengan"],
    indefinido: ["tuve", "tuviste", "tuvo", "tuvimos", "tuvisteis", "tuvieron"],
    futuro: "tendr",
    note: "e ← ie مع إضافة g في yo: tengo, tienes, tiene.",
    ex: ["Tengo dos hermanos.", "عندي أخوان."],
  },
  {
    inf: "hacer",
    ar: "يفعل",
    kind: "er",
    tag: "irregular",
    presente: ["hago", "haces", "hace", "hacemos", "hacéis", "hacen"],
    subjuntivo: ["haga", "hagas", "haga", "hagamos", "hagáis", "hagan"],
    indefinido: ["hice", "hiciste", "hizo", "hicimos", "hicisteis", "hicieron"],
    futuro: "har",
    participio: "hecho",
    ex: ["¿Qué haces el sábado?", "ماذا تفعل يوم السبت؟"],
  },
  {
    inf: "saber",
    ar: "يعرف",
    kind: "er",
    tag: "irregular",
    presente: ["sé", "sabes", "sabe", "sabemos", "sabéis", "saben"],
    subjuntivo: ["sepa", "sepas", "sepa", "sepamos", "sepáis", "sepan"],
    indefinido: ["supe", "supiste", "supo", "supimos", "supisteis", "supieron"],
    futuro: "sabr",
    ex: ["Sé tocar la guitarra.", "أعرف عزف الجيتار."],
  },
  {
    inf: "decir",
    ar: "يقول",
    kind: "ir",
    tag: "irregular",
    presente: ["digo", "dices", "dice", "decimos", "decís", "dicen"],
    subjuntivo: ["diga", "digas", "diga", "digamos", "digáis", "digan"],
    indefinido: ["dije", "dijiste", "dijo", "dijimos", "dijisteis", "dijeron"],
    futuro: "dir",
    participio: "dicho",
    ex: ["Te diré la verdad.", "سأخبرك الحقيقة."],
  },
  {
    inf: "venir",
    ar: "يأتي",
    kind: "ir",
    tag: "irregular",
    presente: ["vengo", "vienes", "viene", "venimos", "venís", "vienen"],
    subjuntivo: ["venga", "vengas", "venga", "vengamos", "vengáis", "vengan"],
    indefinido: ["vine", "viniste", "vino", "vinimos", "vinisteis", "vinieron"],
    futuro: "vendr",
    ex: ["Espero que vengas.", "آمل أن تأتي."],
  },
  {
    inf: "poner",
    ar: "يضع",
    kind: "er",
    tag: "irregular",
    presente: ["pongo", "pones", "pone", "ponemos", "ponéis", "ponen"],
    subjuntivo: ["ponga", "pongas", "ponga", "pongamos", "pongáis", "pongan"],
    indefinido: ["puse", "pusiste", "puso", "pusimos", "pusisteis", "pusieron"],
    futuro: "pondr",
    participio: "puesto",
    ex: ["Pongo la mesa.", "أجهّز الطاولة."],
  },
  {
    inf: "salir",
    ar: "يخرج",
    kind: "ir",
    tag: "irregular",
    presente: ["salgo", "sales", "sale", "salimos", "salís", "salen"],
    subjuntivo: ["salga", "salgas", "salga", "salgamos", "salgáis", "salgan"],
    futuro: "saldr",
    ex: ["Mi vuelo sale a las ocho.", "رحلتي تغادر الساعة الثامنة."],
  },
  {
    inf: "conocer",
    ar: "يعرف (شخصاً/مكاناً)",
    kind: "er",
    tag: "irregular",
    presente: ["conozco", "conoces", "conoce", "conocemos", "conocéis", "conocen"],
    subjuntivo: ["conozca", "conozcas", "conozca", "conozcamos", "conozcáis", "conozcan"],
    ex: ["Quiero conocer México.", "أريد أن أتعرف على المكسيك."],
  },
  {
    inf: "ver",
    ar: "يرى",
    kind: "er",
    tag: "irregular",
    presente: ["veo", "ves", "ve", "vemos", "veis", "ven"],
    subjuntivo: ["vea", "veas", "vea", "veamos", "veáis", "vean"],
    indefinido: ["vi", "viste", "vio", "vimos", "visteis", "vieron"],
    imperfecto: ["veía", "veías", "veía", "veíamos", "veíais", "veían"],
    participio: "visto",
    ex: ["¿Has visto la película?", "هل شاهدت الفيلم؟"],
  },
  {
    inf: "dar",
    ar: "يعطي",
    kind: "ar",
    tag: "irregular",
    presente: ["doy", "das", "da", "damos", "dais", "dan"],
    subjuntivo: ["dé", "des", "dé", "demos", "deis", "dén"],
    indefinido: ["di", "diste", "dio", "dimos", "disteis", "dieron"],
    ex: ["Te doy mi número.", "أعطيك رقمي."],
  },
];

export const VERB_BY_INF: Record<string, Verb> = Object.fromEntries(
  VERBS.map((v) => [v.inf, v]),
);
