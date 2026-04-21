import type { Kysely } from "kysely";

import { configDialectRegistry } from "../src/dialects";
import { createKyselyFromOptions } from "../src/kysely.factory";
import type { KyselyDatabaseShape, KyselyFromConfigOptions } from "../src/types";

describe("createKyselyFromOptions type generation naming", () => {
  const originalPgFactory = configDialectRegistry.pg;

  afterEach(() => {
    configDialectRegistry.pg = originalPgFactory;
    jest.restoreAllMocks();
  });

  it("derives db interface name from module name", async () => {
    const fakeDb = { destroy: jest.fn() } as unknown as Kysely<KyselyDatabaseShape>;
    const dialectFactory = jest.fn<Promise<Kysely<KyselyDatabaseShape>>, [KyselyFromConfigOptions]>(
      async () => fakeDb
    );
    configDialectRegistry.pg = dialectFactory as typeof configDialectRegistry.pg;

    const result = await createKyselyFromOptions({
      name: "workflow",
      source: "config",
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      typeGeneration: {
        enabled: true,
        outputPath: "src/db/workflow-types.generated.ts"
      }
    });

    expect(result).toBe(fakeDb);
    expect(dialectFactory).toHaveBeenCalledWith(
      expect.objectContaining({
        typeGeneration: expect.objectContaining({
          enabled: true,
          outputPath: "src/db/workflow-types.generated.ts",
          dbInterfaceName: "WorkflowDB"
        })
      })
    );
  });

  it("keeps explicit dbInterfaceName when provided", async () => {
    const fakeDb = { destroy: jest.fn() } as unknown as Kysely<KyselyDatabaseShape>;
    const dialectFactory = jest.fn<Promise<Kysely<KyselyDatabaseShape>>, [KyselyFromConfigOptions]>(
      async () => fakeDb
    );
    configDialectRegistry.pg = dialectFactory as typeof configDialectRegistry.pg;

    await createKyselyFromOptions({
      name: "workflow",
      source: "config",
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      typeGeneration: {
        enabled: true,
        dbInterfaceName: "CustomWorkflowDB"
      }
    });

    expect(dialectFactory).toHaveBeenCalledWith(
      expect.objectContaining({
        typeGeneration: expect.objectContaining({
          dbInterfaceName: "CustomWorkflowDB"
        })
      })
    );
  });

  it("forwards explicit defaultSchema to dialect options", async () => {
    const fakeDb = { destroy: jest.fn() } as unknown as Kysely<KyselyDatabaseShape>;
    const dialectFactory = jest.fn<Promise<Kysely<KyselyDatabaseShape>>, [KyselyFromConfigOptions]>(
      async () => fakeDb
    );
    configDialectRegistry.pg = dialectFactory as typeof configDialectRegistry.pg;

    await createKyselyFromOptions({
      source: "config",
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      defaultSchema: "workflow"
    });

    expect(dialectFactory).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultSchema: "workflow"
      })
    );
  });

  it("falls back to typeGeneration schema as defaultSchema", async () => {
    const fakeDb = { destroy: jest.fn() } as unknown as Kysely<KyselyDatabaseShape>;
    const dialectFactory = jest.fn<Promise<Kysely<KyselyDatabaseShape>>, [KyselyFromConfigOptions]>(
      async () => fakeDb
    );
    configDialectRegistry.pg = dialectFactory as typeof configDialectRegistry.pg;

    await createKyselyFromOptions({
      source: "config",
      dialect: "pg",
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      typeGeneration: {
        enabled: true,
        schema: "workflow"
      }
    });

    expect(dialectFactory).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultSchema: "workflow"
      })
    );
  });
});
