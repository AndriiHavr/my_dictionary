import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { sqlClient } from "./index.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = resolve(currentDirectory, "../migrations");
const migrationFiles = (await readdir(migrationsDirectory))
  .filter((file) => file.endsWith(".sql"))
  .sort();

await sqlClient`
  create table if not exists lml_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )
`;

const appliedRows = await sqlClient<{ name: string }[]>`
  select name from lml_migrations
`;
const applied = new Set(appliedRows.map((row) => row.name));

for (const migrationFile of migrationFiles) {
  if (applied.has(migrationFile)) continue;
  const migrationSql = await readFile(resolve(migrationsDirectory, migrationFile), "utf8");
  await sqlClient.begin(async (transaction) => {
    await transaction.unsafe(migrationSql);
    await transaction`
      insert into lml_migrations (name) values (${migrationFile})
    `;
  });
  console.log(`Applied ${migrationFile}`);
}

await sqlClient.end();
console.log("Database migrations completed.");
