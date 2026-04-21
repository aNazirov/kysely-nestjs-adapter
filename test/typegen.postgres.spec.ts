import { writeFile } from "node:fs/promises";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { ensurePostgresTypesFile } from "../src/typegen/postgres";

const mockGenerate = jest.fn();
const MockCodegenPostgresDialect = jest.fn().mockImplementation(() => ({}));

jest.mock("kysely-codegen", () => ({
  generate: mockGenerate,
  PostgresDialect: MockCodegenPostgresDialect
}));

jest.mock("pg", () => ({
  Pool: jest.fn().mockImplementation(() => ({}))
}));

jest.mock("kysely", () => ({
  Kysely: jest.fn().mockImplementation(() => ({
    destroy: jest.fn().mockResolvedValue(undefined)
  })),
  PostgresDialect: jest.fn().mockImplementation(() => ({}))
}));

const STUB_DB_CONTENT = "export interface DB {}\n";

describe("ensurePostgresTypesFile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGenerate.mockResolvedValue(STUB_DB_CONTENT);
  });

  it("calls kysely-codegen generate and writes the file", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    const result = await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath
    });

    expect(result.generated).toBe(true);
    expect(result.outputPath).toBe(outputPath);
    expect(mockGenerate).toHaveBeenCalledTimes(1);
    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({ outFile: null, typeOnlyImports: true })
    );
  });

  it("skips generation when file already exists", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");
    await writeFile(outputPath, "existing content", "utf8");

    const result = await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath
    });

    expect(result.generated).toBe(false);
    expect(mockGenerate).not.toHaveBeenCalled();
  });

  it("preserves upper-case acronym in db interface name (WorkflowDB)", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath,
      dbInterfaceName: "WorkflowDB"
    });

    const content = await readFile(outputPath, "utf8");
    expect(content).toContain("export interface WorkflowDB {}");
    expect(content).toContain("export type DB = WorkflowDB;");
    expect(content).not.toContain("export interface DB {");
    expect(content).not.toContain("export interface Workflowdb {}");
  });

  it("converts underscore-separated dbInterfaceName to PascalCase (workflow_db -> WorkflowDb)", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath,
      dbInterfaceName: "workflow_db"
    });

    const content = await readFile(outputPath, "utf8");
    expect(content).toContain("export interface WorkflowDb {}");
    expect(content).toContain("export type DB = WorkflowDb;");
  });

  it("passes single schema as defaultSchemas and includePattern to codegen", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath,
      schema: "workflow"
    });

    expect(MockCodegenPostgresDialect).toHaveBeenCalledWith({ defaultSchemas: ["workflow"] });
    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultSchemas: ["workflow"],
        includePattern: "workflow.*"
      })
    );
  });

  it("uses includePattern for multi-schema and no defaultSchemas override for naming", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "kysely-nest-adapter-"));
    const outputPath = path.join(tempDir, "types.generated.ts");

    await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath,
      schemas: ["workflow", "archive"]
    });

    expect(MockCodegenPostgresDialect).toHaveBeenCalledWith({
      defaultSchemas: ["workflow", "archive"]
    });
    const generateCall = mockGenerate.mock.calls[0][0] as Record<string, unknown>;
    expect(generateCall.includePattern).toBe("{workflow,archive}.*");
    expect(generateCall).not.toHaveProperty("defaultSchemas");
  });

  it("resolves outputPath relative to cwd when given a relative path", async () => {
    const relativePath = "src/db/types.generated.ts";
    const expectedAbsPath = path.resolve(process.cwd(), relativePath);

    const result = await ensurePostgresTypesFile({
      connection: "postgres://localhost/test",
      outputPath: relativePath
    });

    expect(result.outputPath).toBe(expectedAbsPath);
  });
});
