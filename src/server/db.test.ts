import { afterAll, expect, test } from "vitest";
import { getDb, getPool } from "./db";

afterAll(() => getPool().end());

test("Prisma can run a query on the local database", async () => {
  const db = getDb();
  const plan = db.raw.sql`SELECT 1 AS answer`.returnsRow({ answer: "pg/int4@1" }).build();

  expect(await db.query(plan)).toEqual([{ answer: 1 }]);
});

test("the pool stays small and lets idle connections go quickly", () => {
  expect(getPool().options).toMatchObject({ max: 5, idleTimeoutMillis: 5000 });
});
