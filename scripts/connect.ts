import { Client } from "pg";

export async function connect(url: string): Promise<Client> {
  const client = new Client({ connectionString: url, connectionTimeoutMillis: 3000 });
  try {
    await client.connect();
  } catch {
    throw new Error("Could not connect. If this is the local database, run npm run db:up first.");
  }
  return client;
}
