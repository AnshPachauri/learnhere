import { Client } from "pg";
import { safeErrorCode } from "../src/server/safe-error-code.ts";

export async function connect(url: string): Promise<Client> {
  const client = new Client({ connectionString: url, connectionTimeoutMillis: 10_000 });
  try {
    await client.connect();
  } catch (error) {
    const code = safeErrorCode(error) ?? "no code";
    throw new Error(
      `Could not connect (${code}). If this is the local database, run npm run db:up first.`,
    );
  }
  return client;
}
