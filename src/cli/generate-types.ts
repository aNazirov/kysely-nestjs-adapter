#!/usr/bin/env node

import process from "node:process";

import { ensurePostgresTypesFile, ensurePostgresTypesFiles } from "../typegen";

type ParsedArgs = {
  readonly connection?: string;
  readonly outputPath?: string;
  readonly schema?: string;
  readonly schemas?: readonly string[];
};

const HELP_TEXT = `Generate Kysely DB types from Postgres schema.

Usage:
  kysely-nest-generate-types --connection <url> [--output <path>] [--schema <name>]
  kysely-nest-generate-types --connection <url> [--output <path>] --schemas <name1,name2,...>
  kysely-nest-generate-types [--output <path>] [--schema <name>]

Environment fallback:
  DATABASE_URL
`;

const parseArgs = (argv: readonly string[]): ParsedArgs => {
  const entries = [...argv];
  let connection: string | undefined;
  let outputPath: string | undefined;
  let schema: string | undefined;
  let schemas: readonly string[] | undefined;

  for (let index = 0; index < entries.length; index += 1) {
    const arg = entries[index];

    if (arg === "--help" || arg === "-h") {
      console.log(HELP_TEXT);
      process.exit(0);
    }

    if (arg === "--connection") {
      connection = entries[index + 1];
      index += 1;
      continue;
    }

    if (arg === "--output") {
      outputPath = entries[index + 1];
      index += 1;
      continue;
    }

    if (arg === "--schema") {
      schema = entries[index + 1];
      index += 1;
      continue;
    }

    if (arg === "--schemas") {
      const raw = entries[index + 1];
      schemas = raw
        ?.split(",")
        .map((schemaName) => schemaName.trim())
        .filter((schemaName) => schemaName.length > 0);
      index += 1;
    }
  }

  return {
    ...(connection ? { connection } : {}),
    ...(outputPath ? { outputPath } : {}),
    ...(schema ? { schema } : {}),
    ...(schemas && schemas.length > 0 ? { schemas } : {})
  };
};

const run = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  const connection = args.connection ?? process.env.DATABASE_URL;
  if (!connection) {
    throw new Error('Missing connection string. Use "--connection" or set DATABASE_URL.');
  }

  const generationOptions = {
    connection,
    ...(args.outputPath ? { outputPath: args.outputPath } : {}),
    ...(args.schema ? { schema: args.schema } : {}),
    ...(args.schemas && args.schemas.length > 0 ? { schemas: args.schemas } : {})
  };
  const results =
    args.schemas && args.schemas.length > 0
      ? await ensurePostgresTypesFiles(generationOptions)
      : [await ensurePostgresTypesFile(generationOptions)];

  for (const result of results) {
    const action = result.generated ? "Generated" : "Skipped";
    console.log(`[kysely-nest-adapter] ${action} DB types at ${result.outputPath}`);
  }
};

run().catch((error: unknown) => {
  console.error("[kysely-nest-adapter] Failed to generate DB types.", error);
  process.exitCode = 1;
});
