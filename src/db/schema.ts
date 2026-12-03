import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  serial,
} from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default("متعلم"),
  avatar: text("avatar").notNull().default("🦜"),
  dailyGoal: integer("daily_goal").notNull().default(20),
  xp: integer("xp").notNull().default(0),
  gems: integer("gems").notNull().default(30),
  streak: integer("streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastActiveDay: text("last_active_day"),
  streakFreezes: integer("streak_freezes").notNull().default(1),
  placementLevel: integer("placement_level").notNull().default(1),
  placementDone: boolean("placement_done").notNull().default(false),
  reviewsDone: integer("reviews_done").notNull().default(0),
  chatsDone: integer("chats_done").notNull().default(0),
  variant: text("variant").notNull().default("es"),
  studySeconds: integer("study_seconds").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  whatsappPhone: text("whatsapp_phone"),
  whatsappLinkCode: text("whatsapp_link_code"),
  whatsappLinkExpiresAt: timestamp("whatsapp_link_expires_at"),
  whatsappConnectedAt: timestamp("whatsapp_connected_at"),
  whatsappLastInboundAt: timestamp("whatsapp_last_inbound_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id").notNull(),
    bestAccuracy: integer("best_accuracy").notNull().default(0),
    attempts: integer("attempts").notNull().default(1),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("lesson_progress_profile_lesson_idx").on(t.profileId, t.lessonId)],
);

export const xpEvents = pgTable("xp_events", {
  id: serial("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  source: text("source").notNull(),
  day: text("day").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const srsCards = pgTable(
  "srs_cards",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    box: integer("box").notNull().default(0),
    nextReviewDay: text("next_review_day").notNull(),
    correct: integer("correct").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    lastReviewedAt: timestamp("last_reviewed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("srs_cards_profile_item_idx").on(t.profileId, t.itemKey)],
);

export const verbStats = pgTable(
  "verb_stats",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    verb: text("verb").notNull(),
    tense: text("tense").notNull(),
    correct: integer("correct").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    lastAt: timestamp("last_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("verb_stats_profile_verb_tense_idx").on(t.profileId, t.verb, t.tense)],
);

export const storyProgress = pgTable(
  "story_progress",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    storyId: text("story_id").notNull(),
    bestScore: integer("best_score").notNull().default(0),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("story_progress_profile_story_idx").on(t.profileId, t.storyId)],
);

export const grammarProgress = pgTable(
  "grammar_progress",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    topicId: text("topic_id").notNull(),
    bestScore: integer("best_score").notNull().default(0),
    attempts: integer("attempts").notNull().default(1),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("grammar_progress_profile_topic_idx").on(t.profileId, t.topicId)],
);

export const unitExams = pgTable(
  "unit_exams",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    unitId: text("unit_id").notNull(),
    bestScore: integer("best_score").notNull().default(0),
    attempts: integer("attempts").notNull().default(1),
    passed: boolean("passed").notNull().default(false),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("unit_exams_profile_unit_idx").on(t.profileId, t.unitId)],
);

export const savedWords = pgTable(
  "saved_words",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("saved_words_profile_item_idx").on(t.profileId, t.itemKey)],
);

export const skillStats = pgTable(
  "skill_stats",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    skill: text("skill").notNull(),
    correct: integer("correct").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    lastAt: timestamp("last_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("skill_stats_profile_skill_idx").on(t.profileId, t.skill)],
);

export const writingSubmissions = pgTable("writing_submissions", {
  id: serial("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  promptId: text("prompt_id").notNull(),
  text: text("text").notNull(),
  score: integer("score").notNull().default(0),
  feedback: text("feedback"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const characterProgress = pgTable(
  "character_progress",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    characterId: text("character_id").notNull(),
    scenes: text("scenes").notNull().default("{}"),
    messages: integer("messages").notNull().default(0),
    lastAt: timestamp("last_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("character_progress_profile_char_idx").on(t.profileId, t.characterId)],
);

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  character: text("character"),
  role: text("role").notNull(),
  content: text("content").notNull(),
  correction: text("correction"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userAchievements = pgTable(
  "user_achievements",
  {
    id: serial("id").primaryKey(),
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    achievementId: text("achievement_id").notNull(),
    unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("user_achievements_profile_ach_idx").on(t.profileId, t.achievementId)],
);

export const whatsappWebhookEvents = pgTable("whatsapp_webhook_events", {
  messageId: text("message_id").primaryKey(),
  profileId: text("profile_id").references(() => profiles.id, { onDelete: "set null" }),
  receivedAt: timestamp("received_at").defaultNow().notNull(),
});

export const whatsappVoiceSubmissions = pgTable("whatsapp_voice_submissions", {
  id: serial("id").primaryKey(),
  profileId: text("profile_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  messageId: text("message_id").notNull().references(() => whatsappWebhookEvents.messageId, { onDelete: "cascade" }),
  transcript: text("transcript").notNull(),
  corrected: text("corrected").notNull(),
  feedback: text("feedback").notNull(),
  grammar: text("grammar").notNull(),
  vocabulary: text("vocabulary").notNull(),
  score: integer("score").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ProfileRow = typeof profiles.$inferSelect;
