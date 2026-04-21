import type { Knex } from "knex";

describe("createKyselyFromKnexDialect missing dependency", () => {
  afterEach(() => {
    jest.resetModules();
    jest.dontMock("kysely-knex");
  });

  it("throws actionable error when kysely-knex is unavailable", async () => {
    jest.doMock("kysely-knex", () => {
      throw new Error("Cannot find module 'kysely-knex'");
    });

    const { createKyselyFromKnexDialect } = require("../src/dialects/from-knex") as {
      createKyselyFromKnexDialect: (knex: Knex) => unknown;
    };

    await expect(createKyselyFromKnexDialect({} as Knex)).rejects.toThrow(
      'Missing optional peer dependency "kysely-knex". Install it with `npm i kysely-knex` to use source "knex".'
    );
  });
});
