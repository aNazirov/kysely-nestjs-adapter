import { Kysely } from "kysely";
import type { Knex } from "knex";
import type { PoolConfig } from "pg";

import { ensurePostgresTypesFile } from "../typegen";
import type { KyselyDatabaseShape, KyselyFromKnexOptions } from "../types";

type KyselyKnexExports = {
  KyselyKnexDialect: new (params: {
    knex: Knex;
    kyselySubDialect: unknown;
  }) => unknown;
  PGColdDialect: new () => unknown;
};

const loadKyselyKnex = (): KyselyKnexExports => {
  try {
    return require("kysely-knex") as KyselyKnexExports;
  } catch (error) {
    throw new Error(
      'Missing optional peer dependency "kysely-knex". Install it with `npm i kysely-knex` to use source "knex".',
      { cause: error }
    );
  }
};

const getKnexConnection = (knex: Knex): string | PoolConfig | undefined => {
  const config = knex.client.config as { connection?: string | PoolConfig } | undefined;
  return config?.connection;
};

export const createKyselyFromKnexDialect = async <DB extends KyselyDatabaseShape>(
  knex: Knex,
  options: KyselyFromKnexOptions = {}
): Promise<Kysely<DB>> => {
  const subDialect = options.subDialect ?? "pg";
  if (subDialect !== "pg") {
    throw new Error(`Unsupported knex sub-dialect "${subDialect}".`);
  }

  const typeGeneration = options.typeGeneration;
  const shouldGenerateTypes = typeGeneration?.enabled ?? false;
  if (shouldGenerateTypes) {
    const connection = getKnexConnection(knex);
    if (!connection) {
      const message = "[kysely-nest-adapter] DB type generation skipped: knex connection is not configured.";
      if (typeGeneration?.failOnError ?? false) {
        throw new Error(message);
      }
      // eslint-disable-next-line no-console
      console.warn(message);
    } else {
      try {
        const result = await ensurePostgresTypesFile({
          connection,
          ...(typeGeneration?.outputPath ? { outputPath: typeGeneration.outputPath } : {}),
          ...(typeGeneration?.schema ? { schema: typeGeneration.schema } : {})
        });

        if (result.generated) {
          // eslint-disable-next-line no-console
          console.info(`[kysely-nest-adapter] Generated DB types at ${result.outputPath}`);
        }
      } catch (error) {
        if (typeGeneration?.failOnError ?? false) {
          throw error;
        }
        // eslint-disable-next-line no-console
        console.warn("[kysely-nest-adapter] DB type generation failed, continuing without generated types.", error);
      }
    }
  }

  const { KyselyKnexDialect, PGColdDialect } = loadKyselyKnex();
  return new Kysely<DB>({
    dialect: new KyselyKnexDialect({
      knex,
      kyselySubDialect: new PGColdDialect()
    }) as never
  });
};
