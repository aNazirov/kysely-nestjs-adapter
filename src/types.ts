import type { InjectionToken, ModuleMetadata } from "@nestjs/common";
import type { Knex } from "knex";
import type { PoolConfig } from "pg";

export type KyselyDatabaseShape = object;

export type SupportedKnexSubDialect = "pg";
export type SupportedConfigDialect = "pg";

export interface KyselyTypeGenerationOptions {
  /**
   * Enables DB type file generation on application startup.
   * When enabled, generation runs only if the output file does not exist yet.
   */
  readonly enabled?: boolean;
  /**
   * Destination path for generated DB types.
   * Relative paths are resolved from process.cwd().
   *
   * @default "src/db/types.generated.ts"
   */
  readonly outputPath?: string;
  /**
   * Interface name for the generated database shape.
   * If omitted, defaults to `DB`.
   * When module `name` is set, adapter auto-derives `<PascalName>DB`.
   */
  readonly dbInterfaceName?: string;
  /**
   * Postgres schema name used for introspection.
   * Tables are generated with flat names (no schema prefix) in the output.
   * Requires `kysely-codegen` to be installed as a dev dependency.
   *
   * @default "public"
   */
  readonly schema?: string;
  /**
   * Postgres schemas to include in a single combined types file.
   * Tables from each schema are keyed as `"schema.table"` in the generated `DB` interface.
   * When set, takes precedence over `schema`.
   * Requires `kysely-codegen` to be installed as a dev dependency.
   */
  readonly schemas?: readonly string[];
  /**
   * Throw startup error when generation fails instead of warning and continuing.
   *
   * @default false
   */
  readonly failOnError?: boolean;
}

export interface KyselyModuleBaseOptions {
  readonly name?: string;
  readonly isGlobal?: boolean;
  /**
   * Runtime default schema used by Kysely query builders.
   * Applied automatically so tables resolve without per-query `withSchema(...)`.
   */
  readonly defaultSchema?: string;
}

export interface KyselyKnexSourceOptions extends KyselyModuleBaseOptions {
  readonly source: "knex";
  /**
   * Existing Knex instance from the host app.
   * This path is implemented through the official `kysely-knex` adapter.
   */
  readonly knex: Knex;
  readonly subDialect?: SupportedKnexSubDialect;
  readonly typeGeneration?: KyselyTypeGenerationOptions;
}

export interface KyselyConfigSourceOptions extends KyselyModuleBaseOptions {
  readonly source: "config";
  readonly dialect: SupportedConfigDialect;
  readonly connection: string | PoolConfig;
  readonly typeGeneration?: KyselyTypeGenerationOptions;
}

export type KyselyModuleOptions = KyselyKnexSourceOptions | KyselyConfigSourceOptions;

export interface KyselyModuleAsyncOptions<
  FactoryArgs extends readonly unknown[] = readonly unknown[]
> extends Pick<ModuleMetadata, "imports"> {
  readonly name?: string;
  readonly isGlobal?: boolean;
  readonly inject?: readonly InjectionToken[];
  readonly useFactory: (...args: FactoryArgs) => Promise<KyselyModuleOptions> | KyselyModuleOptions;
}

export interface KyselyFromKnexOptions {
  /**
   * Knex -> Kysely translation uses `kysely-knex` sub-dialects.
   */
  readonly subDialect?: SupportedKnexSubDialect;
  readonly defaultSchema?: string;
  readonly typeGeneration?: KyselyTypeGenerationOptions;
}

export interface KyselyFromConfigOptions {
  readonly dialect: SupportedConfigDialect;
  readonly connection: string | PoolConfig;
  readonly defaultSchema?: string;
  readonly typeGeneration?: KyselyTypeGenerationOptions;
}
