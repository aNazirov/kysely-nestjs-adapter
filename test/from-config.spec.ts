import "reflect-metadata";

import { Kysely } from "kysely";

import { createKyselyFromConfigDialect } from "../src/dialects/from-config";
import { createKyselyFromConfig } from "../src/kysely.factory";
import { ensurePostgresTypesFile } from "../src/typegen";

jest.mock("../src/typegen", () => ({
  ensurePostgresTypesFile: jest.fn().mockResolvedValue({
    generated: true,
    outputPath: "src/db/types.generated.ts"
  })
}));

jest.mock("pg", () => ({
  Pool: jest.fn().mockImplementation(() => ({
    end: jest.fn().mockResolvedValue(undefined)
  }))
}));

describe("createKyselyFromConfigDialect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("runs type generation when enabled", async () => {
    const db = await createKyselyFromConfigDialect({
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      typeGeneration: {
        enabled: true
      }
    });

    expect(db).toBeInstanceOf(Kysely);
    expect(ensurePostgresTypesFile).toHaveBeenCalledTimes(1);
  });

  it("skips type generation when disabled", async () => {
    const db = await createKyselyFromConfigDialect({
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db"
    });

    expect(db).toBeInstanceOf(Kysely);
    expect(ensurePostgresTypesFile).not.toHaveBeenCalled();
  });

  it("applies runtime default schema when provided", async () => {
    const withSchemaSpy = jest.spyOn(Kysely.prototype, "withSchema");

    const db = await createKyselyFromConfigDialect({
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      defaultSchema: "workflow"
    });

    expect(db).toBeInstanceOf(Kysely);
    expect(withSchemaSpy).toHaveBeenCalledWith("workflow");
  });

  it("runs multi-schema generation by passing schemas to ensurePostgresTypesFile", async () => {
    const db = await createKyselyFromConfigDialect({
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      typeGeneration: {
        enabled: true,
        schemas: ["workflow", "public"]
      }
    });

    expect(db).toBeInstanceOf(Kysely);
    expect(ensurePostgresTypesFile).toHaveBeenCalledWith(
      expect.objectContaining({
        schemas: ["workflow", "public"]
      })
    );
    expect(ensurePostgresTypesFile).toHaveBeenCalledTimes(1);
  });
});

describe("createKyselyFromConfig", () => {
  it("creates Kysely instance from a postgres connection string", async () => {
    const db = await createKyselyFromConfig<Record<string, never>>({
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db"
    });

    expect(db).toBeInstanceOf(Kysely);
    await db.destroy();
  });

  it("throws for unsupported dialects", async () => {
    await expect(
      createKyselyFromConfig<Record<string, never>>({
        dialect: "pgx" as "pg",
        connection: "postgres://postgres:postgres@localhost:5432/test_db"
      })
    ).rejects.toThrow('Unsupported config dialect "pgx"');
  });
});
