---
name: nest-dynamic-module
description: Builds NestJS DynamicModule providers with forRoot and forRootAsync, named injection tokens, and lifecycle-safe cleanup. Use when creating or changing NestJS module wiring.
---

# Nest Dynamic Module

## Use Cases
- Expose module APIs via `forRoot` and `forRootAsync`.
- Support multiple instances with named tokens.
- Wire cleanup logic through `OnModuleDestroy`.

## Workflow
1. Define token helpers (`getToken(name?)`) and default token constants.
2. Build a provider with `useFactory` for sync options and async options.
3. Return `DynamicModule` with `providers` + `exports` and optional `global`.
4. Add a lifecycle cleanup provider that calls resource destroy methods.
5. Provide an injection decorator for consumers.

## Quality Checks
- `forRoot` and `forRootAsync` produce equivalent runtime object shape.
- Named and default tokens both resolve in testing module.
- Cleanup is idempotent and does not destroy external owner-managed clients.
