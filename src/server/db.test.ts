import { afterEach, expect, test } from "vitest";
import { getDb, getPool } from "./db";

afterEach(() => getPool().end());

test("Prisma can run a query on the local database", async () => {
  const db = getDb();
  const plan = db.raw.sql`SELECT 1 AS answer`.returnsRow({ answer: "pg/int4@1" }).build();

  expect(await db.query(plan)).toEqual([{ answer: 1 }]);
});
