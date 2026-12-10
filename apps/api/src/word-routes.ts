import type { FastifyInstance } from "fastify";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  normalizeTerm,
  wordInputSchema,
  wordListQuerySchema,
  wordPatchSchema,
  type WordEntry,
  type WordInput,
} from "@lml/contracts";
import { contexts, db, translations, words } from "@lml/database";
import { hydrateWords } from "./word-mapper.js";

const findOwnedWord = async (
  userId: string,
  wordId: string,
): Promise<WordEntry | null> => {
  const [row] = await db
    .select()
    .from(words)
    .where(and(eq(words.id, wordId), eq(words.userId, userId)))
    .limit(1);
  if (!row) return null;
  return (await hydrateWords([row]))[0] ?? null;
};

const insertChildren = async (
  transaction: Parameters<Parameters<typeof db.transaction>[0]>[0],
  wordId: string,
  input: Pick<WordInput, "translations" | "contexts">,
): Promise<void> => {
  if (input.translations.length > 0) {
    await transaction.insert(translations).values(
      input.translations.map((translation, position) => ({
        wordId,
        text: translation.text,
        isPrimary: translation.isPrimary || position === 0,
        position,
      })),
    );
  }
  if (input.contexts.length > 0) {
    await transaction.insert(contexts).values(
      input.contexts.map((context) => ({
        wordId,
        sourceText: context.sourceText,
        translatedText: context.translatedText,
        sourceUrl: context.sourceUrl,
      })),
    );
  }
};

export const registerWordRoutes = async (
  app: FastifyInstance,
): Promise<void> => {
  app.get("/api/words", { preHandler: app.authenticate }, async (request) => {
    const query = wordListQuerySchema.parse(request.query);
    const conditions: SQL[] = [eq(words.userId, request.user.sub)];

    if (query.query) {
      const pattern = `%${query.query}%`;
      conditions.push(
        or(
          ilike(words.term, pattern),
          sql`exists (
              select 1 from ${translations}
              where ${translations.wordId} = ${words.id}
              and ${translations.text} ilike ${pattern}
            )`,
        )!,
      );
    }
    if (query.letter)
      conditions.push(ilike(words.normalizedTerm, `${query.letter}%`));
    if (query.status) conditions.push(eq(words.status, query.status));
    if (query.favorite !== undefined)
      conditions.push(eq(words.favorite, query.favorite));

    const where = and(...conditions)!;
    const order =
      query.sort === "recent"
        ? desc(words.createdAt)
        : query.sort === "encounters"
          ? desc(words.encounterCount)
          : asc(words.normalizedTerm);
    const offset = (query.page - 1) * query.pageSize;

    const [[totalRow], rows] = await Promise.all([
      db.select({ value: count() }).from(words).where(where),
      db
        .select()
        .from(words)
        .where(where)
        .orderBy(order)
        .limit(query.pageSize)
        .offset(offset),
    ]);
    const total = totalRow?.value ?? 0;

    return {
      items: await hydrateWords(rows),
      page: query.page,
      pageSize: query.pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  });

  app.get(
    "/api/words/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const word = await findOwnedWord(request.user.sub, id);
      return word ?? reply.notFound("Word not found");
    },
  );

  app.post(
    "/api/words",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const input = wordInputSchema.parse(request.body);
      const normalizedTerm = normalizeTerm(input.term);
      const [duplicate] = await db
        .select({ id: words.id })
        .from(words)
        .where(
          and(
            eq(words.userId, request.user.sub),
            eq(words.normalizedTerm, normalizedTerm),
            eq(words.sourceLanguage, input.sourceLanguage),
            eq(words.targetLanguage, input.targetLanguage),
          ),
        )
        .limit(1);

      if (duplicate) {
        return reply.code(409).send({
          error: `“${input.term.trim()}” is already in your lexicon. Open the existing entry to edit it.`,
        });
      }

      const wordId = await db.transaction(async (transaction) => {
        const [created] = await transaction
          .insert(words)
          .values({
            userId: request.user.sub,
            term: input.term,
            normalizedTerm,
            sourceLanguage: input.sourceLanguage,
            targetLanguage: input.targetLanguage,
            phonetic: input.phonetic,
            audioUrl: input.audioUrl,
            note: input.note,
            status: input.status,
            favorite: input.favorite,
            encounterCount: input.encounterCount,
          })
          .returning({ id: words.id });
        if (!created) throw new Error("Could not create word");
        await insertChildren(transaction, created.id, input);
        return created.id;
      });

      const word = await findOwnedWord(request.user.sub, wordId);
      return reply.code(201).send(word);
    },
  );

  app.patch(
    "/api/words/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const patch = wordPatchSchema.parse(request.body);
      const existing = await findOwnedWord(request.user.sub, id);
      if (!existing) return reply.notFound("Word not found");

      await db.transaction(async (transaction) => {
        const update: Partial<typeof words.$inferInsert> = {
          updatedAt: new Date(),
        };
        if (patch.term !== undefined) {
          update.term = patch.term;
          update.normalizedTerm = normalizeTerm(patch.term);
        }
        if (patch.sourceLanguage !== undefined)
          update.sourceLanguage = patch.sourceLanguage;
        if (patch.targetLanguage !== undefined)
          update.targetLanguage = patch.targetLanguage;
        if (patch.phonetic !== undefined) update.phonetic = patch.phonetic;
        if (patch.audioUrl !== undefined) update.audioUrl = patch.audioUrl;
        if (patch.note !== undefined) update.note = patch.note;
        if (patch.status !== undefined) update.status = patch.status;
        if (patch.favorite !== undefined) update.favorite = patch.favorite;
        if (patch.encounterCount !== undefined)
          update.encounterCount = patch.encounterCount;

        await transaction
          .update(words)
          .set(update)
          .where(and(eq(words.id, id), eq(words.userId, request.user.sub)));

        if (patch.translations !== undefined) {
          await transaction
            .delete(translations)
            .where(eq(translations.wordId, id));
          await insertChildren(transaction, id, {
            translations: patch.translations,
            contexts: [],
          });
        }
        if (patch.contexts !== undefined) {
          await transaction.delete(contexts).where(eq(contexts.wordId, id));
          await insertChildren(transaction, id, {
            translations: [],
            contexts: patch.contexts,
          });
        }
      });

      return findOwnedWord(request.user.sub, id);
    },
  );

  app.delete(
    "/api/words/:id",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const deleted = await db
        .delete(words)
        .where(and(eq(words.id, id), eq(words.userId, request.user.sub)))
        .returning({ id: words.id });
      if (deleted.length === 0) return reply.notFound("Word not found");
      return reply.code(204).send();
    },
  );

  app.get("/api/stats", { preHandler: app.authenticate }, async (request) => {
    const owner = eq(words.userId, request.user.sub);
    const countWhere = async (condition?: SQL): Promise<number> => {
      const [result] = await db
        .select({ value: count() })
        .from(words)
        .where(condition ? and(owner, condition) : owner);
      return result?.value ?? 0;
    };
    const [total, newCount, learning, known, favorites] = await Promise.all([
      countWhere(),
      countWhere(eq(words.status, "new")),
      countWhere(eq(words.status, "learning")),
      countWhere(eq(words.status, "known")),
      countWhere(eq(words.favorite, true)),
    ]);
    return { total, new: newCount, learning, known, favorites };
  });

  app.get(
    "/api/export",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const rows = await db
        .select()
        .from(words)
        .where(eq(words.userId, request.user.sub))
        .orderBy(asc(words.normalizedTerm));
      const payload = {
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        words: await hydrateWords(rows),
      };
      reply.header(
        "Content-Disposition",
        'attachment; filename="lml-dictionary.json"',
      );
      return payload;
    },
  );

  app.get(
    "/api/enrich/:term",
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { term } = request.params as { term: string };
      const response = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`,
        { signal: AbortSignal.timeout(5_000) },
      );
      if (!response.ok) return reply.notFound("No dictionary data found");
      const data = (await response.json()) as Array<{
        phonetic?: string;
        phonetics?: Array<{ text?: string; audio?: string }>;
      }>;
      const entry = data[0];
      const withAudio = entry?.phonetics?.find((phonetic) => phonetic.audio);
      return {
        phonetic: entry?.phonetic || withAudio?.text || "",
        audioUrl: withAudio?.audio || "",
      };
    },
  );
};
