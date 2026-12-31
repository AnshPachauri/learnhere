import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { afterEach, expect, test, vi } from "vitest";
import { getPool } from "../../src/server/db";
import { createDatabaseIfMissing, prepareTestDatabase } from "./test-database";

const localServer = "postgresql://learnhere:marker-secret@localhost:5433";

afterEach(() => {
  vi.restoreAllMocks();
});

test.each([
  ["the development database", `${localServer}/learnhere`],
  [
    "a Neon host",
    "postgresql://someone:password@ep-example-123-pooler.ap-southeast-1.aws.neon.tech/learnhere_test?sslmode=verify-full",
  ],
  ["a host hidden in the query", `${localServer}/learnhere_test?host=ep-example-123.neon.tech`],
  ["another port", "postgresql://learnhere:marker-secret@localhost:5432/learnhere_test"],
])("refuses %s before connecting, without showing the password", async (_case, url) => {
  const connect = vi.spyOn(Client.prototype, "connect").mockImplementation(() => undefined);

  const refusal = await prepareTestDatabase(url).then(() => "not refused", String);

  expect(refusal).toContain("localhost:5433/learnhere_test");
  expect(refusal).not.toMatch(/marker-secret|password/);
  expect(connect).not.toHaveBeenCalled();
});

test("the app code under test is connected to the test database, which has the tables", async () => {
  const { rows } = await getPool().query(
    "SELECT current_database() AS name, to_regclass('users')::text AS users",
  );
  await getPool().end();

  expect(rows).toEqual([{ name: "learnhere_test", users: "users" }]);
});

test("test runs that start together can all create the same database", async () => {
  const name = `learnhere_test_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client("postgresql://learnhere:learnhere@localhost:5433/postgres");
  await admin.connect();
  try {
    await Promise.all(Array.from({ length: 10 }, () => createDatabaseIfMissing(name)));

    const { rows } = await admin.query("SELECT datname FROM pg_database WHERE datname = $1", [
      name,
    ]);
    expect(rows).toEqual([{ datname: name }]);
  } finally {
    await admin.query(`DROP DATABASE IF EXISTS "${name}"`);
    await admin.end();
  }
});
