import "reflect-metadata";

import { Test } from "@nestjs/testing";
import { Kysely } from "kysely";
import knexFactory from "knex";

import { DEFAULT_KYSELY_TOKEN, getKyselyToken } from "../src/constants";
import * as kyselyFactory from "../src/kysely.factory";
import { KyselyModule } from "../src/kysely.module";

interface TestDb {
  users: {
    id: number;
  };
}

describe("KyselyModule", () => {
  it("resolves default token through forRoot", async () => {
    const testingModule = await Test.createTestingModule({
      imports: [
        KyselyModule.forRoot<TestDb>({
          source: "config",
          dialect: "pg",
          connection: "postgres://postgres:postgres@localhost:5432/test_db"
        })
      ]
    }).compile();

    const db = testingModule.get<Kysely<TestDb>>(DEFAULT_KYSELY_TOKEN);
    expect(db).toBeInstanceOf(Kysely);

    await testingModule.close();
  });

  it("resolves named token through forRootAsync", async () => {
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

    const testingModule = await Test.createTestingModule({
      imports: [
        KyselyModule.forRootAsync<TestDb>({
          name: "analytics",
          useFactory: () => ({
            source: "knex",
            knex
          })
        })
      ]
    }).compile();

    const db = testingModule.get<Kysely<TestDb>>(getKyselyToken("analytics"));
    expect(db).toBeInstanceOf(Kysely);

    await testingModule.close();
    await knex.destroy();
  });

  it("calls destroy on module close for async knex source", async () => {
    const destroy = jest.fn<Promise<void>, []>().mockResolvedValue(undefined);
    const fakeDb = { destroy } as unknown as Kysely<TestDb>;
    const factorySpy = jest
      .spyOn(kyselyFactory, "createKyselyFromOptions")
      .mockImplementation(async () => fakeDb as never);

    const testingModule = await Test.createTestingModule({
      imports: [
        KyselyModule.forRootAsync<TestDb>({
          name: "reporting",
          useFactory: () => ({
            source: "knex",
            knex: {} as ReturnType<typeof knexFactory>
          })
        })
      ]
    }).compile();

    const db = testingModule.get<Kysely<TestDb>>(getKyselyToken("reporting"));
    expect(db).toBe(fakeDb);
    expect(factorySpy).toHaveBeenCalledTimes(1);

    await testingModule.close();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
