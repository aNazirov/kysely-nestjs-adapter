import "reflect-metadata";

import { Kysely } from "kysely";
import knexFactory from "knex";

import { createKyselyFromKnex } from "../src/kysely.factory";

describe("createKyselyFromKnex", () => {
  it("creates Kysely instance from existing knex", async () => {
    const knex = knexFactory({
      client: "pg",
      connection: {
        host: "localhost",
        port: 5432,
        user: "postgres",
        password: "postgres",
        database: "test_db"
      }
    });

    const db = await createKyselyFromKnex<Record<string, never>>(knex);

    expect(db).toBeInstanceOf(Kysely);
    await db.destroy();
    await knex.destroy();
  });
});
