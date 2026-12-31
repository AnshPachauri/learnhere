import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { Client } from "pg";
import { createDatabaseIfMissing, testDatabaseUrl, withDatabase } from "./test-database";

const overlapLimitMs = 15_000;

async function dropDatabase(name: string): Promise<void> {
  const admin = new Client(withDatabase(testDatabaseUrl, "postgres"));
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${admin.escapeIdentifier(name)} WITH (FORCE)`);
  } finally {
    await admin.end();
  }
}

export async function createThrowawayDatabase() {
  const name = `learnhere_test_${randomUUID().replaceAll("-", "")}`;
  const url = withDatabase(testDatabaseUrl, name);
  await createDatabaseIfMissing(name);
  const client = new Client(url);
  await client.connect();

  return {
    url,
    client,
    drop: async () => {
      await client.end();
      await dropDatabase(name);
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
