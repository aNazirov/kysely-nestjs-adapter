import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { ensurePostgresTypesFile, ensurePostgresTypesFiles } from "../src/typegen/postgres";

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
    expect(content).not.toContain('import type { Generated } from "kysely";');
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

  it("generates one file per schema when schemas are provided", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    const results = await ensurePostgresTypesFiles({
      connection: "postgres://postgres:postgres@localhost:5432/test_db",
      outputPath,
      schemas: ["workflow", "archive"]
    });

    expect(results).toHaveLength(3);
    const workflowContent = await readFile(path.join(tempDir, "workflow-types.generated.ts"), "utf8");
    const archiveContent = await readFile(path.join(tempDir, "archive-types.generated.ts"), "utf8");
    const combinedContent = await readFile(outputPath, "utf8");
    expect(workflowContent).toContain("export interface WorkflowDB {}");
    expect(archiveContent).toContain("export interface ArchiveDB {}");
    expect(combinedContent).toContain('import type { DB as Schema1DB } from "./workflow-types.generated";');
    expect(combinedContent).toContain('import type { DB as Schema2DB } from "./archive-types.generated";');
    expect(combinedContent).toContain('export interface DB {}');
    expect(combinedContent).not.toContain("PrefixSchemaTables");
  });
});
