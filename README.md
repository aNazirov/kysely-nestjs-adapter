# Kysely Nest Adapter

NestJS-oriented adapter for gradual migration from Knex to Kysely.

The library provides two bootstrap paths:

1. Reuse existing Knex instance via `kysely-knex`.
2. Create Kysely from Postgres connection config.

## Install

```bash
npm i kysely-nest-adapter
npm i @nestjs/common @nestjs/core kysely reflect-metadata
```

### Peer dependencies

Required in host project:

```bash
npm i @nestjs/common @nestjs/core kysely reflect-metadata
```

Optional by source:

- `source: "config"` (`dialect: "pg"`): `npm i pg`
- `source: "knex"`: `npm i knex kysely-knex`

## Scenario 1: Existing Knex -> Kysely

This flow always uses the official `kysely-knex` adapter under the hood.
Make sure `knex` and `kysely-knex` are installed in the host project.

```ts
import { Module } from "@nestjs/common";
import knexFactory from "knex";
import { KyselyModule } from "kysely-nest-adapter";
import type { DB } from "./db/types.generated";

const knex = knexFactory({
  client: "pg",
  connection: process.env.DATABASE_URL
});

@Module({
  imports: [
    KyselyModule.forRoot<DB>({
      source: "knex",
      knex,
      typeGeneration: {
        enabled: true,
        outputPath: "src/db/types.generated.ts"
      }
    })
  ]
})
export class AppModule {}
```

`source: "knex"` type generation is supported for `pg` sub-dialect and requires
connection config on the knex instance (`knex.client.config.connection`).

Use in service:

```ts
import { Injectable } from "@nestjs/common";
import { Kysely } from "kysely";
import { InjectKysely } from "kysely-nest-adapter";
import type { DB } from "./db/types.generated";

@Injectable()
export class UsersService {
  constructor(@InjectKysely() private readonly db: Kysely<DB>) {}
}
```

## Scenario 2: Connection String -> Kysely

```ts
import { Module } from "@nestjs/common";
import { KyselyModule } from "kysely-nest-adapter";

@Module({
  imports: [
    KyselyModule.forRoot({
      source: "config",
      dialect: "pg",
      connection: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/app",
      defaultSchema: "workflow" // optional runtime default schema
    })
  ]
})
export class AppModule {}
```

### Auto-generate DB types on startup

For `source: "config"` + `dialect: "pg"`, you can enable schema introspection to generate
`DB` typings if the target file does not exist yet.

```ts
KyselyModule.forRoot({
  source: "config",
  dialect: "pg",
  connection: process.env.DATABASE_URL!,
  defaultSchema: "workflow", // optional runtime default schema
  typeGeneration: {
    enabled: true,
    outputPath: "src/db/types.generated.ts", // optional
    dbInterfaceName: "DB", // optional
    schema: "public", // optional single schema
    schemas: ["workflow", "archive"], // optional multi-schema (separate files)
    failOnError: false // optional: continue app startup on generation errors
  }
});
```

When module `name` is provided (for example `name: "workflow"`), the adapter auto-derives
the generated interface name as `<PascalName>DB` (for example `WorkflowDB`) unless
`typeGeneration.dbInterfaceName` is explicitly set.

If `defaultSchema` is not provided, runtime queries fall back to `typeGeneration.schema`
when present.

When `typeGeneration.schemas` is set, generator creates one file per schema:
- `outputPath: "src/db/types.generated.ts"` + `schemas: ["workflow", "archive"]`
- generates:
  - `src/db/types.generated.ts` (combined DB type for all selected schemas)
  - `src/db/workflow-types.generated.ts`
  - `src/db/archive-types.generated.ts`

Combined `DB` file contains flat keys in `schema.table` format, so one Kysely instance
can type-check queries across selected schemas.

Then wire generated type into module registration:

```ts
import { KyselyModule } from "kysely-nest-adapter";
import type { DB } from "./db/types.generated";

KyselyModule.forRoot<DB>({
  source: "config",
  dialect: "pg",
  connection: process.env.DATABASE_URL!
});
```

Generated file includes:

- `DB` interface with all tables from selected schema
- per-table interfaces
- `Generated<T>` marker for identity/serial-like columns

If generation fails and `failOnError` is `false`, adapter logs warning and keeps startup going.

### CLI generation

You can also generate the file manually (or in CI):

```bash
npm run build
npm run generate-types -- --connection "$DATABASE_URL" --output src/db/types.generated.ts
npm run generate-types -- --connection "$DATABASE_URL" --output src/db/types.generated.ts --schemas workflow,archive
```

or with env fallback:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/app npx kysely-nest-generate-types
```

## forRootAsync with ConfigService

```ts
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { KyselyModule } from "kysely-nest-adapter";
import type { DB } from "./db/types.generated";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    KyselyModule.forRootAsync<DB>({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        source: "config",
        dialect: "pg",
        connection: config.getOrThrow<string>("DATABASE_URL")
      })
    })
  ]
})
export class AppModule {}
```

## Multi DB Tokens

Named instances are supported:

```ts
KyselyModule.forRootAsync({
  name: "analytics",
  useFactory: () => ({ source: "config", dialect: "pg", connection: process.env.ANALYTICS_URL! })
});
```

Inject with:

```ts
import type { AnalyticsDB } from "./db/analytics.types.generated";

constructor(@InjectKysely("analytics") private readonly analyticsDb: Kysely<AnalyticsDB>) {}
```

## Standalone Factories (without Nest)

```ts
import knexFactory from "knex";
import { createKyselyFromConfig, createKyselyFromKnex } from "kysely-nest-adapter";

const dbFromConfig = await createKyselyFromConfig({
  dialect: "pg",
  connection: process.env.DATABASE_URL!
});

const knex = knexFactory({ client: "pg", connection: process.env.DATABASE_URL });
const dbFromKnex = await createKyselyFromKnex(knex);
```
