import { inArray } from "drizzle-orm";
import type { WordEntry } from "@lml/contracts";
import { contexts, db, translations, words } from "@lml/database";

type WordRow = typeof words.$inferSelect;

export const hydrateWords = async (rows: WordRow[]): Promise<WordEntry[]> => {
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return [];

  const [translationRows, contextRows] = await Promise.all([
    db
      .select()
      .from(translations)
      .where(inArray(translations.wordId, ids))
      .orderBy(translations.position),
    db.select().from(contexts).where(inArray(contexts.wordId, ids)),
  ]);

  return rows.map((row) => ({
    id: row.id,
    term: row.term,
    normalizedTerm: row.normalizedTerm,
    sourceLanguage: row.sourceLanguage,
    targetLanguage: row.targetLanguage,
    phonetic: row.phonetic,
    audioUrl: row.audioUrl,
    note: row.note,
    status: row.status,
    favorite: row.favorite,
    encounterCount: row.encounterCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    translations: translationRows
      .filter((translation) => translation.wordId === row.id)
      .map((translation) => ({
        id: translation.id,
        text: translation.text,
        isPrimary: translation.isPrimary,
      })),
    contexts: contextRows
      .filter((context) => context.wordId === row.id)
      .map((context) => ({
        id: context.id,
        sourceText: context.sourceText,
        translatedText: context.translatedText,
        sourceUrl: context.sourceUrl,
      })),
  }));
};
