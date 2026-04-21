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

For DB type generation (`typeGeneration.enabled: true` or CLI):

```bash
npm i --save-dev kysely-codegen
```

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

Type generation is powered by [`kysely-codegen`](https://github.com/RobinBlomberg/kysely-codegen).
Install it as a dev dependency before enabling this feature:

```bash
npm i --save-dev kysely-codegen
```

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
    schema: "workflow", // optional: generate types for a single schema (flat table names)
    schemas: ["workflow", "archive"], // optional: generate types for multiple schemas
    failOnError: false // optional: continue app startup on generation errors
  }
});
```

When module `name` is provided (for example `name: "workflow"`), the adapter auto-derives
the generated interface name as `<PascalName>DB` (for example `WorkflowDB`) unless
`typeGeneration.dbInterfaceName` is explicitly set.

If `defaultSchema` is not provided, runtime queries fall back to `typeGeneration.schema`
when present.

#### Single schema

`schema: "workflow"` generates a single file with flat table names:

```ts
export interface DB {
  documents: DocumentsTable;
  // ...
}
```

#### Multi-schema

`schemas: ["workflow", "archive"]` generates a single combined file where tables are keyed
as `"schema.table"`:

```ts
export interface DB {
  "workflow.documents": WorkflowDocumentsTable;
  "archive.records": ArchiveRecordsTable;
  // ...
}
```

Query with fully-qualified names:

```ts
db.selectFrom("workflow.documents").selectAll().execute();
```

#### Wiring the generated type

```ts
import { KyselyModule } from "kysely-nest-adapter";
import type { DB } from "./db/types.generated";

KyselyModule.forRoot<DB>({
  source: "config",
  dialect: "pg",
  connection: process.env.DATABASE_URL!
});
```

Generation runs once on startup when the output file is absent. If generation fails and
`failOnError` is `false`, the adapter logs a warning and continues startup.

> **Migration note (v0.4.0):** If you used an earlier version, delete your old
> `*.generated.ts` file and let the adapter regenerate it. The output format has changed
> (kysely-codegen produces richer types including `Timestamp`, `Numeric`, and enum support).

### CLI generation

You can also generate the file manually (or in CI):

```bash
npm run build
npm run generate-types -- --connection "$DATABASE_URL" --output src/db/types.generated.ts
npm run generate-types -- --connection "$DATABASE_URL" --output src/db/types.generated.ts --schema workflow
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
