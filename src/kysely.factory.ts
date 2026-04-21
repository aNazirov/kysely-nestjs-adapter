import type { Kysely } from "kysely";
import type { Knex } from "knex";

import { configDialectRegistry } from "./dialects";
import { createKyselyFromKnexDialect } from "./dialects/from-knex";
import type {
  KyselyDatabaseShape,
  KyselyFromConfigOptions,
  KyselyFromKnexOptions,
  KyselyModuleOptions
} from "./types";

export const createKyselyFromKnex = async <DB extends KyselyDatabaseShape>(
  knex: Knex,
  options: KyselyFromKnexOptions = {}
): Promise<Kysely<DB>> => createKyselyFromKnexDialect<DB>(knex, options);

export const createKyselyFromConfig = async <DB extends KyselyDatabaseShape>(
  options: KyselyFromConfigOptions
): Promise<Kysely<DB>> => {
  const dialectFactory = configDialectRegistry[options.dialect];
  if (!dialectFactory) {
    throw new Error(`Unsupported config dialect "${options.dialect}"`);
  }

  return dialectFactory<DB>(options);
};

export const createKyselyFromOptions = async <DB extends KyselyDatabaseShape>(
  options: KyselyModuleOptions
): Promise<Kysely<DB>> => {
  if (options.source === "knex") {
    const knexOptions = {
      ...(options.subDialect ? { subDialect: options.subDialect } : {}),
      ...(options.typeGeneration ? { typeGeneration: options.typeGeneration } : {})
    };
    return createKyselyFromKnex<DB>(options.knex, {
      ...knexOptions
    });
  }

  return createKyselyFromConfig<DB>({
    dialect: options.dialect,
    connection: options.connection,
    ...("typeGeneration" in options && options.typeGeneration
      ? { typeGeneration: options.typeGeneration }
      : {})
  });
};
