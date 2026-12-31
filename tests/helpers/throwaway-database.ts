import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { Client } from "pg";
import { createDatabaseIfMissing, testDatabaseUrl, withDatabase } from "./test-database";

const overlapLimitMs = 15_000;

const randomName = () => `learnhere_test_${randomUUID().replaceAll("-", "")}`;

async function runAsAdmin(query: string): Promise<void> {
  const admin = new Client(withDatabase(testDatabaseUrl, "postgres"));
  await admin.connect();
  try {
    await admin.query(query);
  } finally {
    await admin.end();
  }
}

export async function createThrowawayDatabase() {
  const name = randomName();
  const url = withDatabase(testDatabaseUrl, name);
  await createDatabaseIfMissing(name);
  const client = new Client(url);
  await client.connect();

  return {
    name,
    url,
    client,
    drop: async () => {
      await client.end();
      await runAsAdmin(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    },
  };
}

export async function createDatabaseWithOwnLogin() {
  const database = await createThrowawayDatabase();
  const { client, name } = database;
  const user = randomName();
  const password = `p@ss/${randomUUID()}`;
  await client.query(`CREATE ROLE "${user}" LOGIN PASSWORD ${client.escapeLiteral(password)}`);
  await client.query(`ALTER DATABASE "${name}" OWNER TO "${user}"`);
  const url = new URL(database.url);
  url.username = user;
  url.password = password;

  return {
    ...database,
    url: url.href,
    secrets: [user, password, url.password],
    drop: async () => {
      await database.drop();
      await runAsAdmin(`DROP ROLE IF EXISTS "${user}"`);
    },
  };
}

export async function waitUntilWaiting(client: Client, connections: number): Promise<void> {
  const deadline = Date.now() + overlapLimitMs;
  let waiting = 0;
  while (Date.now() < deadline) {
    const { rows } = await client.query<{ waiting: number }>(
      `SELECT count(DISTINCT pid)::int AS waiting FROM pg_locks
       WHERE NOT granted
         AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`,
    );
    waiting = rows[0]?.waiting ?? 0;
    if (waiting === connections) return;
    await pause(25);
  }
  throw new Error(`No overlap: expected ${connections} waiting connections, last saw ${waiting}`);
}
