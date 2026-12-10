import { z } from "zod";

export const wordStatuses = ["new", "learning", "known"] as const;
export const wordStatusSchema = z.enum(wordStatuses);
export type WordStatus = z.infer<typeof wordStatusSchema>;

export const normalizeTerm = (value: string): string =>
  value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");

const languageCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(12)
  .regex(/^[a-z]{2,3}(?:-[A-Z]{2})?$/, "Use a valid language code");

export const translationInputSchema = z.object({
  text: z.string().trim().min(1).max(500),
  isPrimary: z.boolean().default(false),
});

export const contextInputSchema = z.object({
  sourceText: z.string().trim().min(1).max(2_000),
  translatedText: z.string().trim().max(2_000).default(""),
  sourceUrl: z.union([z.url(), z.literal("")]).default(""),
});

export const wordInputSchema = z.object({
  term: z.string().trim().min(1).max(180),
  sourceLanguage: languageCodeSchema.default("en"),
  targetLanguage: languageCodeSchema.default("uk"),
  phonetic: z.string().trim().max(180).default(""),
  audioUrl: z.union([z.url(), z.literal("")]).default(""),
  note: z.string().trim().max(5_000).default(""),
  status: wordStatusSchema.default("new"),
  favorite: z.boolean().default(false),
  encounterCount: z.number().int().min(1).max(1_000_000).default(1),
  translations: z.array(translationInputSchema).min(1).max(12),
  contexts: z.array(contextInputSchema).max(12).default([]),
});

export const wordPatchSchema = wordInputSchema.partial();

export const authInputSchema = z.object({
  email: z.email().transform((value) => value.toLocaleLowerCase("en-US")),
  password: z.string().min(8).max(128),
});

export const wordListQuerySchema = z.object({
  query: z.string().trim().max(180).default(""),
  letter: z.string().regex(/^[a-z]$/i).transform((value) => value.toLowerCase()).optional(),
  status: wordStatusSchema.optional(),
  favorite: z.coerce.boolean().optional(),
  sort: z.enum(["alphabetical", "recent", "encounters"]).default("alphabetical"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(250).default(100),
});

export type WordInput = z.infer<typeof wordInputSchema>;
export type WordPatch = z.infer<typeof wordPatchSchema>;
export type WordListQuery = z.infer<typeof wordListQuerySchema>;

export interface Translation {
  id: string;
  text: string;
  isPrimary: boolean;
}

export interface WordContext {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceUrl: string;
}

export interface WordEntry {
  id: string;
  term: string;
  normalizedTerm: string;
  sourceLanguage: string;
  targetLanguage: string;
  phonetic: string;
  audioUrl: string;
  note: string;
  status: WordStatus;
  favorite: boolean;
  encounterCount: number;
  createdAt: string;
  updatedAt: string;
  translations: Translation[];
  contexts: WordContext[];
}

export interface WordListResponse {
  items: WordEntry[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export interface DictionaryStats {
  total: number;
  new: number;
  learning: number;
  known: number;
  favorites: number;
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
}
