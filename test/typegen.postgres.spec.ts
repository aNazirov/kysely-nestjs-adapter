import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { ensurePostgresTypesFile } from "../src/typegen/postgres";

jest.mock("pg", () => ({
  Pool: jest.fn().mockImplementation(() => ({
    query: jest.fn().mockResolvedValue({ rows: [] }),
    end: jest.fn().mockResolvedValue(undefined)
  }))
}));

describe("ensurePostgresTypesFile interface naming", () => {
  it("preserves upper-case acronym in db interface name", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "workflow.types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      outputPath,
      dbInterfaceName: "WorkflowDB"
    });

    const content = await readFile(outputPath, "utf8");
    expect(content).toContain("export interface WorkflowDB {}");
    expect(content).not.toContain("export interface Workflowdb {}");
  });

  it("converts underscore-separated name to PascalCase", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "workflow.types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      outputPath,
      dbInterfaceName: "workflow_db"
    });

    const content = await readFile(outputPath, "utf8");
    expect(content).toContain("export interface WorkflowDb {}");
  });
});
