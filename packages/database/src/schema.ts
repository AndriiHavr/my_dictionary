import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const wordStatus = pgEnum("word_status", ["new", "learning", "known"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    displayName: varchar("display_name", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const words = pgTable(
  "words",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    term: varchar("term", { length: 180 }).notNull(),
    normalizedTerm: varchar("normalized_term", { length: 180 }).notNull(),
    sourceLanguage: varchar("source_language", { length: 12 }).default("en").notNull(),
    targetLanguage: varchar("target_language", { length: 12 }).default("uk").notNull(),
    phonetic: varchar("phonetic", { length: 180 }).default("").notNull(),
    audioUrl: text("audio_url").default("").notNull(),
    note: text("note").default("").notNull(),
    status: wordStatus("status").default("new").notNull(),
    favorite: boolean("favorite").default(false).notNull(),
    encounterCount: integer("encounter_count").default(1).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("words_owner_term_languages_unique").on(
      table.userId,
      table.normalizedTerm,
      table.sourceLanguage,
      table.targetLanguage,
    ),
    index("words_owner_status_idx").on(table.userId, table.status),
    index("words_owner_favorite_idx").on(table.userId, table.favorite),
    index("words_owner_term_idx").on(table.userId, table.normalizedTerm),
  ],
);

export const translations = pgTable(
  "translations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    wordId: uuid("word_id")
      .notNull()
      .references(() => words.id, { onDelete: "cascade" }),
    text: varchar("text", { length: 500 }).notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    position: integer("position").default(0).notNull(),
  },
  (table) => [index("translations_word_idx").on(table.wordId)],
);

export const contexts = pgTable(
  "contexts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    wordId: uuid("word_id")
      .notNull()
      .references(() => words.id, { onDelete: "cascade" }),
    sourceText: text("source_text").notNull(),
    translatedText: text("translated_text").default("").notNull(),
    sourceUrl: text("source_url").default("").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("contexts_word_idx").on(table.wordId)],
);

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    color: varchar("color", { length: 16 }).default("#7c6df2").notNull(),
  },
  (table) => [uniqueIndex("tags_owner_name_unique").on(table.userId, table.name)],
);

export const wordTags = pgTable(
  "word_tags",
  {
    wordId: uuid("word_id")
      .notNull()
      .references(() => words.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.wordId, table.tagId] })],
);
