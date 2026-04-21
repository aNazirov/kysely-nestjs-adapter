# /add-dialect

Use this command to add a new DB dialect support path.

## Steps
1. Create `src/dialects/from-config-<name>.ts`.
2. Register `<name>` in `src/dialects/index.ts`.
3. Extend `createKyselyFromConfig` branch logic.
4. Update `KyselyModuleOptions` dialect union.
5. Add tests and README notes for the new dialect.
