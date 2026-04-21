---
name: optional-peer-deps
description: Implements optional peer dependency runtime loading with clear fallback errors. Use when a package should only be required for specific feature paths.
---

# Optional Peer Deps

## Goal
Allow feature-specific dependencies (`pg`, `knex`, `kysely-knex`) to stay optional while preserving clear runtime failures when missing.

## Pattern
1. Keep packages in `peerDependencies`.
2. Mark optional packages in `peerDependenciesMeta`.
3. Resolve optional modules lazily inside feature functions.
4. Throw explicit install guidance when package loading fails.

## Error Message Template
Use this pattern:

`Missing optional peer dependency \"<pkg>\". Install it to use source '<source>'.`

## Guardrails
- Do not top-level import optional packages.
- Keep type-only imports acceptable with `import type`.
- Ensure tests validate missing-package error paths.
