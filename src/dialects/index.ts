import { createKyselyFromConfigDialect } from "./from-config";

export const configDialectRegistry: Record<"pg", typeof createKyselyFromConfigDialect> = {
  pg: createKyselyFromConfigDialect
};

// TODO: Add mysql2 and mssql registry entries in follow-up iterations.
