import { Kysely, PostgresDialect } from "kysely";
import type { PoolConfig } from "pg";

import { ensurePostgresTypesFile, ensurePostgresTypesFiles } from "../typegen";
import type { KyselyDatabaseShape, KyselyFromConfigOptions } from "../types";

type PgExports = {
  Pool: new (config?: PoolConfig) => unknown;
};

const loadPg = (): PgExports => {
  try {
    return require("pg") as PgExports;
  } catch (error) {
    throw new Error('Missing optional peer dependency "pg". Install it to use source "config".', {
      cause: error
    });
  }
};

export const createKyselyFromConfigDialect = async <DB extends KyselyDatabaseShape>(
  options: KyselyFromConfigOptions
): Promise<Kysely<DB>> => {
  if (options.dialect !== "pg") {
    throw new Error(`Unsupported config dialect "${options.dialect}".`);
  }

  const typeGeneration = options.typeGeneration;
  const shouldGenerateTypes = typeGeneration?.enabled ?? false;
  if (shouldGenerateTypes) {
    const failOnError = typeGeneration?.failOnError ?? false;

    try {
      const generationOptions = {
        connection: options.connection,
        ...(typeGeneration?.outputPath ? { outputPath: typeGeneration.outputPath } : {}),
        ...(typeGeneration?.dbInterfaceName ? { dbInterfaceName: typeGeneration.dbInterfaceName } : {}),
        ...(typeGeneration?.schema ? { schema: typeGeneration.schema } : {}),
        ...(typeGeneration?.schemas ? { schemas: typeGeneration.schemas } : {})
      };
      const results =
        typeGeneration?.schemas && typeGeneration.schemas.length > 0
          ? await ensurePostgresTypesFiles(generationOptions)
          : [await ensurePostgresTypesFile(generationOptions)];

      for (const result of results) {
        if (!result.generated) {
          continue;
        }
        console.info(`[kysely-nest-adapter] Generated DB types at ${result.outputPath}`);
      }
    } catch (error) {
      if (failOnError) {
        throw error;
      }

      console.warn("[kysely-nest-adapter] DB type generation failed, continuing without generated types.", error);
    }
  }

  const { Pool } = loadPg();
  const pool = new Pool(
    typeof options.connection === "string" ? { connectionString: options.connection } : options.connection
  );

  const db = new Kysely<DB>({
    dialect: new PostgresDialect({
      pool: pool as never
    })
  });

  const runtimeSchema = options.defaultSchema ?? options.typeGeneration?.schema;
  if (!runtimeSchema) {
    return db;
  }

  return db.withSchema(runtimeSchema) as unknown as Kysely<DB>;
};
