# LML — Living Memory Lexicon

LML is a personal English–Ukrainian vocabulary workspace built around words you actually encounter. It keeps translations, pronunciation, context and learning progress together in a typed, tested full-stack application.

## What it does

- saves words, translations, pronunciation, notes and real sentence context;
- searches both English terms and Ukrainian translations;
- tracks `new`, `learning` and `known` states;
- supports favorites, encounter counts, sorting and alphabet filters;
- plays dictionary audio when available and falls back to browser speech;
- exports a complete JSON backup;
- imports all 1,093 entries from the original dictionary;
- works as a three-pane desktop app and adapts to tablet and mobile layouts.

## Stack

| Layer                | Technology                                           |
| -------------------- | ---------------------------------------------------- |
| Web client           | React 19, TypeScript, Vite, TanStack Query           |
| API                  | Fastify 5, Zod, JWT in an HTTP-only cookie           |
| Database             | PostgreSQL 17, Drizzle ORM, SQL migrations           |
| Quality              | Vitest, Testing Library, strict TypeScript, Prettier |
| Local infrastructure | Docker Compose                                       |

## Start locally

Prerequisites: Node.js 22+, npm and Docker Desktop.

```bash
npm install
copy .env.example .env
docker compose up -d
npm run db:migrate
npm run dev
```

Open `http://localhost:5173`, create an account, then optionally import the old vocabulary into that account:

```bash
npm run import:legacy -- you@example.com
```

The importer is idempotent: running it again skips existing words.

## Useful commands

```bash
npm run dev          # web + API in watch mode
npm run build        # production builds for every workspace
npm run start --workspace @lml/api
npm test
npm run typecheck
npm run format:check
npm run db:migrate
```

## Repository map

```text
apps/
  web/                 React interface and browser-side API client
  api/                 authentication and dictionary HTTP routes
packages/
  contracts/           shared Zod schemas and TypeScript types
  database/            Drizzle schema, migration runner and legacy importer
legacy-v1/             untouched original project for comparison
docs/
  ARCHITECTURE.md       design decisions and request/data flow
  STUDY-GUIDE.uk.md     one-week code-reading plan in Ukrainian
```

The original snapshot is also preserved in the `legacy-v1` Git tag. The rewrite lives on the `codex/v2-modern-rewrite` branch until it is reviewed and merged.

## Security model

- passwords are hashed with bcrypt;
- the session token is stored in an HTTP-only, same-site cookie;
- every dictionary query is scoped to the authenticated user;
- request bodies and query strings are validated with shared Zod schemas;
- secrets stay in `.env`, which is not committed.

For deployment, replace the development JWT secret and database password, enable HTTPS, set `NODE_ENV=production`, and point `WEB_ORIGIN` to the deployed frontend.

## Why the old version is still here

This repository is also a learning artifact. `legacy-v1/` makes it possible to compare the same product idea before and after introducing components, API boundaries, schema validation, a relational database, migrations and automated tests. Nothing from the first project was erased.

See [the architecture notes](docs/ARCHITECTURE.md) for the reasoning behind the structure.
