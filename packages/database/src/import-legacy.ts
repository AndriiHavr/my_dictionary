import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { and, eq } from "drizzle-orm";
import { normalizeTerm } from "@lml/contracts";
import { db, sqlClient, translations, users, words } from "./index.js";

interface LegacyWord {
  word: string;
  transcription: [string, string];
  description: string[];
  countOfRepeatWord: number;
}

const argumentsAfterScript = process.argv.slice(2);
const accountArgument = argumentsAfterScript.find((argument) =>
  argument.startsWith("--account="),
);
const legacyEmailArgument = argumentsAfterScript.find((argument) =>
  argument.startsWith("--email="),
);
const positionalEmail = argumentsAfterScript.find((argument) => !argument.startsWith("-"));
const email = (accountArgument?.slice("--account=".length) ??
  legacyEmailArgument?.slice("--email=".length) ??
  positionalEmail)
  ?.trim()
  .toLocaleLowerCase("en-US");

if (!email) {
  throw new Error("Pass an existing account: npm run import:legacy -- you@example.com");
}

const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

if (!user) {
  throw new Error(`Register ${email} in the app before importing the legacy dictionary.`);
}

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const legacyPath = resolve(currentDirectory, "../../../legacy-v1/exList.js");
const legacySource = await readFile(legacyPath, "utf8");
const objectStart = legacySource.indexOf("{");
const objectEnd = legacySource.lastIndexOf("}");

if (objectStart < 0 || objectEnd <= objectStart) {
  throw new Error("Could not parse legacy-v1/exList.js");
}

const legacyDictionary = JSON.parse(
  legacySource.slice(objectStart, objectEnd + 1),
) as Record<string, LegacyWord[]>;

let imported = 0;
let skipped = 0;

for (const legacyWord of Object.values(legacyDictionary).flat()) {
  const normalizedTerm = normalizeTerm(legacyWord.word);
  const existing = await db
    .select({ id: words.id })
    .from(words)
    .where(
      and(
        eq(words.userId, user.id),
        eq(words.normalizedTerm, normalizedTerm),
        eq(words.sourceLanguage, "en"),
        eq(words.targetLanguage, "uk"),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    skipped += 1;
    continue;
  }

  await db.transaction(async (transaction) => {
    const [created] = await transaction
      .insert(words)
      .values({
        userId: user.id,
        term: legacyWord.word,
        normalizedTerm,
        sourceLanguage: "en",
        targetLanguage: "uk",
        phonetic: legacyWord.transcription[0] ?? "",
        audioUrl: legacyWord.transcription[1] ?? "",
        encounterCount: Math.max(1, legacyWord.countOfRepeatWord || 1),
      })
      .returning({ id: words.id });

    if (!created) throw new Error(`Could not import ${legacyWord.word}`);

    const legacyTranslations = legacyWord.description
      .map((value) => value.trim())
      .filter(Boolean);

    await transaction.insert(translations).values(
      (legacyTranslations.length > 0 ? legacyTranslations : ["—"]).map((text, index) => ({
        wordId: created.id,
        text,
        isPrimary: index === 0,
        position: index,
      })),
    );
  });

  imported += 1;
}

await sqlClient.end();
console.log(`Legacy import finished: ${imported} imported, ${skipped} skipped.`);
