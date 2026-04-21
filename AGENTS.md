# Kysely NestJS Library - Agent Instructions

## Mission
Build an adapter library that accepts either an existing Knex instance or a DB config and returns a ready-to-use Kysely instance integrated with NestJS DI.

## Non-negotiable Invariants
1. Runtime packages (`kysely`, `knex`, `pg`, `kysely-knex`, `@nestjs/*`) are declared in `peerDependencies`. `dependencies` stays empty.
2. TypeScript is strict with `noImplicitAny` and `exactOptionalPropertyTypes`. Avoid `any` in public API.
3. Public options are a discriminated union on `source: 'knex' | 'config'`.
4. Module shutdown must call `kysely.destroy()`. Never destroy external Knex directly.
5. Dialect architecture stays extensible: add files under `src/dialects/` and register in `src/dialects/index.ts`.
6. `@InjectKysely(name?)` supports named tokens for multi-DB setup.

## Definition Of Done
- `npm run lint` passes.
- `npm run typecheck` passes.
- `npm test` passes with meaningful API coverage.
- `npm run build` produces CJS, ESM and type declarations.
- `README.md` reflects public API changes.

## Git Discipline
- Use Conventional Commits (`feat`, `fix`, `test`, `docs`, `chore`).
- Keep one logical change per commit.
- Never commit `dist/`, `node_modules/`, `coverage/`.

## Skills
- Use `.cursor/skills/caveman/SKILL.md` as router for wording tasks.
- Use `.cursor/skills/caveman-commit/SKILL.md` for commit message drafting.
- Use `.cursor/skills/caveman-compress/SKILL.md` for prompt/response compression.
- Do not apply caveman skills to implementation-only requests unless wording help was requested.
