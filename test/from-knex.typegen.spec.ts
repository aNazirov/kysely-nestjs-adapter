import type { Knex } from "knex";
import knexFactory from "knex";

import { createKyselyFromKnexDialect } from "../src/dialects/from-knex";
import { ensurePostgresTypesFile, ensurePostgresTypesFiles } from "../src/typegen";

jest.mock("../src/typegen", () => ({
  ensurePostgresTypesFile: jest.fn().mockResolvedValue({
    generated: true,
    outputPath: "src/db/types.generated.ts"
  }),
  ensurePostgresTypesFiles: jest.fn().mockResolvedValue([
    {
      generated: true,
      outputPath: "src/db/workflow-types.generated.ts"
    }
  ])
}));

describe("createKyselyFromKnexDialect type generation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "info").mockImplementation(() => undefined);
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("runs type generation using knex connection config", async () => {
    const knex = knexFactory({
      client: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db"
    });

    const db = await createKyselyFromKnexDialect(knex, {
      typeGeneration: {
        enabled: true,
        outputPath: "src/db/types.generated.ts"
      }
    });

    expect(ensurePostgresTypesFile).toHaveBeenCalledWith(
      expect.objectContaining({
        outputPath: "src/db/types.generated.ts"
      })
    );
    await db.destroy();
    await knex.destroy();
  });

  it("throws when knex connection is missing and failOnError is true", async () => {
    const knex = {
      client: {
        config: {}
      }
    } as unknown as Knex;

    await expect(
      createKyselyFromKnexDialect(knex, {
        typeGeneration: {
          enabled: true,
          failOnError: true
        }
      })
    ).rejects.toThrow("DB type generation skipped: knex connection is not configured.");
  });

  it("runs multi-schema generation when schemas are provided", async () => {
    const knex = knexFactory({
      client: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db"
    });

    const db = await createKyselyFromKnexDialect(knex, {
      typeGeneration: {
        enabled: true,
        schemas: ["workflow", "public"]
      }
    });

    expect(db).toBeDefined();
    expect(ensurePostgresTypesFiles).toHaveBeenCalledWith(
      expect.objectContaining({
        schemas: ["workflow", "public"]
      })
    );
    expect(ensurePostgresTypesFile).not.toHaveBeenCalled();
    await db.destroy();
    await knex.destroy();
  });
});
