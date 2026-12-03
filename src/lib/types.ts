export type Gender = "m" | "f";
export type Word = [es: string, ar: string, gender?: Gender, note?: string];
export type Phrase = [es: string, ar: string];
export type Fill = { q: string; a: string; o: string[]; ar: string };
export type Tip = { title: string; body: string; ex?: Phrase[] };
export type Lesson = {
  id: string;
  title: string;
  icon: string;
  words: Word[];
  phrases: Phrase[];
  fills: Fill[];
  tip: Tip;
};
export type UnitColor =
  | "violet"
  | "orange"
  | "sky"
  | "pink"
  | "green"
  | "amber"
  | "red"
  | "teal"
  | "indigo"
  | "plum";
export type Unit = {
  id: string;
  title: string;
  subtitle: string;
  color: UnitColor;
  icon: string;
  level: string;
  lessons: Lesson[];
};

export type ItemInfo = {
  key: string;
  es: string;
  ar: string;
  gender?: Gender;
  note?: string;
  lessonId: string;
  lessonTitle: string;
  unitIndex: number;
  kind: "w" | "p" | "f";
};

export type Skill =
  | "vocabulary"
  | "grammar"
  | "verbs"
  | "listening"
  | "speaking"
  | "reading"
  | "writing";

export type Profile = {
  id: string;
  name: string;
  avatar: string;
  dailyGoal: number;
  xp: number;
  gems: number;
  streak: number;
  longestStreak: number;
  streakFreezes: number;
  placementLevel: number;
  placementDone: boolean;
  reviewsDone: number;
  chatsDone: number;
  variant: string;
  studySeconds: number;
  createdAt: string;
};

export type LeaderRow = {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  isMe: boolean;
  isDemo: boolean;
};

export type CardInfo = { box: number; next: string; correct: number; wrong: number };
export type SkillStat = { correct: number; wrong: number };

export type AppState = {
  profile: Profile;
  lessons: Record<string, { bestAccuracy: number; attempts: number }>;
  todayXp: number;
  dailyLessonDone: boolean;
  dailyChallengeDone: boolean;
  weekXp: { day: string; xp: number }[];
  dueKeys: string[];
  learnedCount: number;
  cards: Record<string, CardInfo>;
  achievements: string[];
  stories: Record<string, number>;
  verbs: Record<string, SkillStat>;
  grammar: Record<string, number>;
  exams: Record<string, { best: number; passed: boolean }>;
  savedKeys: string[];
  skills: Record<string, SkillStat>;
  writing: Record<string, number>;
  characters: Record<string, { scenes: Record<string, number>; messages: number }>;
  chatTurns: number;
  leaderboard: LeaderRow[];
  aiAvailable: boolean;
};
