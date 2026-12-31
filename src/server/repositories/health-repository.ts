import type { QueryConfig } from "pg";
import { connectionTimeLimitMs, getPool } from "../db";

let pingInProgress: Promise<void> | undefined;

async function ping(): Promise<void> {
  const deadline = performance.now() + connectionTimeLimitMs;
  const client = await getPool().connect();
  try {
    const timeLeft = Math.max(1, Math.floor(deadline - performance.now()));
    const query: QueryConfig & { query_timeout: number } = {
      text: "SELECT 1",
      query_timeout: timeLeft,
    };
    await client.query(query);
  } catch (error) {
    const closeInsteadOfReuse = true;
    client.release(closeInsteadOfReuse);
    throw error;
  }
  client.release();
}

export function pingDatabase(): Promise<void> {
  pingInProgress ??= ping().finally(() => {
    pingInProgress = undefined;
  });
  return pingInProgress;
}
