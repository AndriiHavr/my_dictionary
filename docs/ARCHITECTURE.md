# LML architecture

## The short version

LML is a small monorepo, not a collection of unrelated folders. Each workspace owns one responsibility, and the shared contracts prevent the frontend, API and importer from silently disagreeing about the shape of a word.

```text
Browser (React)
      │ validated JSON over /api
      ▼
Fastify API ──────► shared Zod contracts
      │
      ▼
Drizzle ORM
      │
      ▼
PostgreSQL
```

## Why this structure

### `apps/web`

Owns interaction and presentation. It does not know SQL and does not hash passwords. TanStack Query handles server state, caching and refreshes; local React state is limited to interface concerns such as the current search, selected word and open editor.

### `apps/api`

Owns HTTP, authentication, authorization and use-case orchestration. A route validates input, checks ownership, performs a transaction and returns a shared response type. It never trusts an ID from the browser without also filtering by the current user.

### `packages/contracts`

Owns the language between layers: Zod schemas, inferred TypeScript types and normalizers. This is the answer to “what exactly is a valid word entry?” in one place.

### `packages/database`

Owns persistence: table definitions, indexes, relations, migration SQL and the legacy importer. Keeping this separate makes database code usable by the API and one-off scripts without copying it.

### `legacy-v1`

An immutable learning reference. It is intentionally not imported by the app at runtime. Only the migration script reads its word dataset.

## A request from click to database

Example: marking a word as known.

1. `WordDetail` calls `onStatus(word, "known")`.
2. `App.tsx` runs a TanStack Query mutation.
3. `api.ts` sends `PATCH /api/words/:id` with `{ "status": "known" }`.
4. Fastify verifies the HTTP-only JWT cookie.
5. Zod parses the patch.
6. The database update includes both `word.id` and `request.user.sub`.
7. The API returns the hydrated word.
8. The client invalidates word and stats queries, so all affected UI refreshes.

The component does not directly mutate a global array. The API does not accept unvalidated browser state. The database is the source of truth.

## Data model

- `users`: account identity and password hash;
- `words`: the core term, language pair, state and personal metadata;
- `translations`: one-to-many meanings with an explicit primary meaning;
- `contexts`: one-to-many sentence examples and optional sources;
- `tags` and `word_tags`: prepared for custom collections without changing `words`.

The unique index on `(user_id, normalized_term, source_language, target_language)` prevents duplicate entries while allowing the same spelling in different language pairs.

## Decisions that are deliberately modest

- Authentication is email/password, not OAuth. It is easier to study and sufficient for the current scope.
- There is no Redux. Server state belongs to TanStack Query; the remaining UI state is small enough for React hooks.
- SQL migrations are plain, reviewable files. A tiny runner avoids introducing a large migration CLI dependency.
- The editor focuses on one primary context but preserves additional imported contexts.
- Pronunciation enrichment is optional. The dictionary remains usable when the third-party dictionary service is unavailable.

## Where to extend next

Good next features fit existing boundaries:

- spaced-repetition sessions: new tables and API routes, then a separate web feature;
- multiple language pairs: already represented in contracts and database columns;
- tags/collections: tables already exist, UI and routes remain;
- password reset and verified email: an authentication feature, not dictionary code;
- end-to-end tests: run the built app against an isolated test database.

Avoid adding a new folder for every function. Add a module when it has an independent reason to change, tests of its own, or a clear boundary with another concern.
