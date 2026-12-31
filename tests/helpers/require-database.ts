import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { Client } from "pg";

export default async function requireDatabase(): Promise<void> {
  const client = new Client({
    connectionString: parseEnv(readFileSync(".env.example", "utf8")).DATABASE_URL,
    connectionTimeoutMillis: 3000,
  });
  try {
    await client.connect();
  } catch {
    throw new Error("The local database is not running: run npm run db:up");
  }
  await client.end();
}
