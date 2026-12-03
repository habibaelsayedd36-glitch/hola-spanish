export type GrammarCategory = "basics" | "verbs" | "tenses" | "connectors" | "advanced";

export type GrammarTable = { headers: string[]; rows: string[][] };
export type GrammarExample = { es: string; ar: string };
export type GrammarMistake = { wrong: string; right: string; why: string };
export type GrammarQuiz = { q: string; options: string[]; answer: number; explain: string };

export type GrammarTopic = {
  id: string;
  title: string;
  titleEs: string;
  icon: string;
  level: "A1" | "A2" | "B1" | "B2";
  category: GrammarCategory;
  summary: string;
  body: string[];
  table?: GrammarTable;
  examples: GrammarExample[];
  mistakes?: GrammarMistake[];
  quiz: GrammarQuiz[];
};

export const GRAMMAR_CATEGORIES: {
  id: GrammarCategory;
  title: string;
  icon: string;
  desc: string;
}[] = [
  { id: "basics", title: "الأساسيات", icon: "🧱", desc: "الجنس، الأدوات، الصفات، وحروف الجر" },
  { id: "verbs", title: "الأفعال", icon: "🔁", desc: "التصريف، الانعكاس، الأمر، والضمائر" },
  { id: "tenses", title: "الأزمنة", icon: "⏳", desc: "الماضي، المستقبل، الشرط، والتمني" },
  { id: "connectors", title: "الروابط", icon: "🔗", desc: "por/para، العطف، وضمائر الوصل" },
  { id: "advanced", title: "متقدم", icon: "🎓", desc: "المجهول، الكلام غير المباشر، والتعابير" },
];

export const GRAMMAR_LEVELS: Record<GrammarTopic["level"], string> = {
  A1: "مبتدئ",
  A2: "مبتدئ متقدم",
  B1: "متوسط",
  B2: "فوق المتوسط",
};
