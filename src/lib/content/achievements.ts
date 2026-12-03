export type AchStats = {
  xp: number;
  streak: number;
  longestStreak: number;
  lessonsDone: number;
  perfectLessons: number;
  unitsDone: number;
  cardsCount: number;
  verbCorrect: number;
  storiesDone: number;
  chatsDone: number;
  reviewsDone: number;
  placementDone: boolean;
  grammarDone: number;
  grammarTotal: number;
  examsPassed: number;
  writingDone: number;
  savedCount: number;
  levelsDone: number;
  studySeconds: number;
  charactersMet: number;
  missionsDone: number;
  chatTurns: number;
};

export type Achievement = {
  id: string;
  title: string;
  desc: string;
  icon: string;
  check: (s: AchStats) => boolean;
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first_lesson", title: "أول خطوة", desc: "أكمل أول درس", icon: "🐣", check: (s) => s.lessonsDone >= 1 },
  { id: "perfect", title: "إجابة كاملة", desc: "أنهِ درساً بدقة 100%", icon: "🎯", check: (s) => s.perfectLessons >= 1 },
  { id: "lessons10", title: "مثابر", desc: "أكمل 10 دروس", icon: "📚", check: (s) => s.lessonsDone >= 10 },
  { id: "lessons40", title: "خريج المسار", desc: "أكمل كل دروس المسار", icon: "🎓", check: (s) => s.lessonsDone >= 40 },
  { id: "unit1", title: "أساس متين", desc: "أكمل وحدة كاملة", icon: "🏅", check: (s) => s.unitsDone >= 1 },
  { id: "unit3", title: "رحّالة", desc: "أكمل 3 وحدات", icon: "🧭", check: (s) => s.unitsDone >= 3 },
  { id: "unit7", title: "متحدث واثق", desc: "أكمل 7 وحدات", icon: "🌍", check: (s) => s.unitsDone >= 7 },
  { id: "streak3", title: "ثلاثة أيام", desc: "سلسلة 3 أيام متتالية", icon: "🔥", check: (s) => s.longestStreak >= 3 },
  { id: "streak7", title: "أسبوع كامل", desc: "سلسلة 7 أيام متتالية", icon: "⚡", check: (s) => s.longestStreak >= 7 },
  { id: "streak30", title: "شهر من الالتزام", desc: "سلسلة 30 يوماً", icon: "👑", check: (s) => s.longestStreak >= 30 },
  { id: "xp500", title: "500 نقطة", desc: "اجمع 500 XP", icon: "💎", check: (s) => s.xp >= 500 },
  { id: "xp2000", title: "2000 نقطة", desc: "اجمع 2000 XP", icon: "🚀", check: (s) => s.xp >= 2000 },
  { id: "xp5000", title: "5000 نقطة", desc: "اجمع 5000 XP", icon: "🏆", check: (s) => s.xp >= 5000 },
  { id: "words50", title: "50 كلمة", desc: "تعلّم 50 كلمة أو جملة", icon: "🗣️", check: (s) => s.cardsCount >= 50 },
  { id: "words150", title: "150 كلمة", desc: "تعلّم 150 كلمة أو جملة", icon: "📖", check: (s) => s.cardsCount >= 150 },
  { id: "words400", title: "400 كلمة", desc: "تعلّم 400 كلمة أو جملة", icon: "📚", check: (s) => s.cardsCount >= 400 },
  { id: "verb50", title: "صائد الأفعال", desc: "50 إجابة صحيحة في مدرّب الأفعال", icon: "🔁", check: (s) => s.verbCorrect >= 50 },
  { id: "verb200", title: "سيّد التصريف", desc: "200 إجابة صحيحة في مدرّب الأفعال", icon: "🧙", check: (s) => s.verbCorrect >= 200 },
  { id: "review30", title: "ذاكرة حديدية", desc: "راجع 30 بطاقة", icon: "🧠", check: (s) => s.reviewsDone >= 30 },
  { id: "story3", title: "قارئ نهم", desc: "أكمل 3 قصص", icon: "📕", check: (s) => s.storiesDone >= 3 },
  { id: "story5", title: "عاشق القصص", desc: "أكمل كل القصص", icon: "📚", check: (s) => s.storiesDone >= 5 },
  { id: "chat2", title: "متحدث", desc: "أكمل محادثتين", icon: "💬", check: (s) => s.chatsDone >= 2 },
  { id: "placement", title: "تحديد المستوى", desc: "خُض اختبار تحديد المستوى", icon: "🧪", check: (s) => s.placementDone },
  { id: "grammar5", title: "بداية القواعد", desc: "أتقن 5 مواضيع قواعد", icon: "📐", check: (s) => s.grammarDone >= 5 },
  { id: "grammar15", title: "عالم القواعد", desc: "أتقن 15 موضوع قواعد", icon: "🏛️", check: (s) => s.grammarDone >= 15 },
  { id: "grammar_all", title: "أستاذ القواعد", desc: "أتقن كل مواضيع القواعد", icon: "👨‍🏫", check: (s) => s.grammarTotal > 0 && s.grammarDone >= s.grammarTotal },
  { id: "exam1", title: "بطل الوحدة", desc: "اجتز اختبار وحدة", icon: "🏆", check: (s) => s.examsPassed >= 1 },
  { id: "exam5", title: "بطل الاختبارات", desc: "اجتز 5 اختبارات وحدات", icon: "🥇", check: (s) => s.examsPassed >= 5 },
  { id: "writing3", title: "كاتب", desc: "أكمل 3 تمارين كتابة", icon: "✍️", check: (s) => s.writingDone >= 3 },
  { id: "saved20", title: "دفتر الكلمات", desc: "احفظ 20 كلمة في دفترك", icon: "⭐", check: (s) => s.savedCount >= 20 },
  { id: "levelA1", title: "شهادة A1", desc: "أكمل وحدات المستوى A1", icon: "🥉", check: (s) => s.levelsDone >= 1 },
  { id: "levelA2", title: "شهادة A2", desc: "أكمل وحدات المستوى A2", icon: "🥈", check: (s) => s.levelsDone >= 2 },
  { id: "levelB1", title: "شهادة B1", desc: "أكمل وحدات المستوى B1", icon: "🥇", check: (s) => s.levelsDone >= 3 },
  { id: "levelB2", title: "شهادة B2", desc: "أكمل كل مستويات المسار", icon: "👑", check: (s) => s.levelsDone >= 4 },
  { id: "study5h", title: "خمس ساعات", desc: "ادرس 5 ساعات إجمالاً", icon: "⏱️", check: (s) => s.studySeconds >= 18000 },
  { id: "char1", title: "صديق جديد", desc: "تحدث مع شخصية إسبانية", icon: "🤝", check: (s) => s.charactersMet >= 1 },
  { id: "char5", title: "دائرة أصدقاء", desc: "تحدث مع 5 شخصيات", icon: "🧑‍🤝‍🧑", check: (s) => s.charactersMet >= 5 },
  { id: "char8", title: "تعرف على الجميع", desc: "تحدث مع كل الشخصيات", icon: "🌟", check: (s) => s.charactersMet >= 8 },
  { id: "mission3", title: "محادث ناجحة", desc: "أكمل 3 مهام محادثة", icon: "🎭", check: (s) => s.missionsDone >= 3 },
  { id: "mission8", title: "بطل المحادثة", desc: "أكمل 8 مهام محادثة", icon: "🏆", check: (s) => s.missionsDone >= 8 },
  { id: "turns100", title: "متحدث نشيط", desc: "أرسل 100 رسالة في المحادثات", icon: "💬", check: (s) => s.chatTurns >= 100 },
];

export const ACHIEVEMENT_BY_ID: Record<string, Achievement> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);
