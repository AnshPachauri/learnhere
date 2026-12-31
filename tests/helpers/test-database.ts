import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { Client } from "pg";

const testServer = "localhost:5433";
const testDatabase = "learnhere_test";
const creationLock = 5433;

function withDatabase(url: string, name: string): string {
  const changed = new URL(url);
  changed.pathname = `/${name}`;
  return changed.href;
}

export const testDatabaseUrl = withDatabase(
  parseEnv(readFileSync(".env.example", "utf8")).DATABASE_URL ?? "",
  testDatabase,
);

export function assertTestDatabase(url: string): void {
  const { host, pathname, search } = new URL(url);
  if (host === testServer && pathname === `/${testDatabase}` && search === "") return;
  throw new Error(`Tests only run against ${testServer}/${testDatabase}, without URL parameters`);
}

export async function createDatabaseIfMissing(name: string): Promise<void> {
  assertTestDatabase(testDatabaseUrl);
  const client = new Client({
    connectionString: withDatabase(testDatabaseUrl, "postgres"),
    connectionTimeoutMillis: 3000,
  });
  try {
    await client.connect();
  } catch {
    throw new Error("The local database is not running: run npm run db:up");
  }
  try {
    await client.query("SELECT pg_advisory_lock($1)", [creationLock]);
    const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (found.rowCount === 0) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  } finally {
    await client.end();
  }
}

export async function prepareTestDatabase(url: string): Promise<void> {
  assertTestDatabase(url);
  await createDatabaseIfMissing(testDatabase);
}
