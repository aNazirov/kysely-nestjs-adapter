import type { Kysely } from "kysely";
import type { Knex } from "knex";

import * as fromKnexDialect from "../src/dialects/from-knex";
import { createKyselyFromKnex } from "../src/kysely.factory";

describe("createKyselyFromKnex delegation", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("delegates to createKyselyFromKnexDialect", async () => {
    type TestDb = {
      users: {
        id: number;
      };
    };

    const fakeDb = { destroy: jest.fn() } as unknown as Kysely<TestDb>;
    const dialectSpy = jest
      .spyOn(fromKnexDialect, "createKyselyFromKnexDialect")
      .mockImplementation(async () => fakeDb as never);

    const fakeKnex = {} as Knex;
    const result = await createKyselyFromKnex<TestDb>(fakeKnex, {
      subDialect: "pg"
    });

    expect(result).toBe(fakeDb);
    expect(dialectSpy).toHaveBeenCalledWith(fakeKnex, { subDialect: "pg" });
  });
});
