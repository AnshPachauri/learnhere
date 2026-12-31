import "server-only";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient, type PoolConfig } from "pg";
import { describeDatabaseErrorCode } from "./database-error-code";
import { getEnv } from "./env";
import type { Contract } from "./prisma/contract.d";
import contractJson from "./prisma/contract.json" with { type: "json" };

export const connectionTimeLimitMs = 3000;
export const queryTimeLimitMs = 5000;

type ConnectCallback = Parameters<Pool["connect"]>[0];

class TimeLimitedPool extends Pool {
  private readonly deadlines = new WeakMap<PoolClient, NodeJS.Timeout>();

  constructor(config: PoolConfig) {
    super(config);
    this.on("release", (_error, client) => clearTimeout(this.deadlines.get(client)));
  }

  override connect(): Promise<PoolClient>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<PoolClient> | void {
    const connecting = this.connectWithTimeLimit();
    if (!callback) return connecting;
    connecting.then(
      (client) => callback(undefined, client, client.release),
      (error) => callback(error, undefined, () => undefined),
    );
  }

  private async connectWithTimeLimit(): Promise<PoolClient> {
    const deadline = performance.now() + queryTimeLimitMs;
    const client = await super.connect();
    const timeLeft = deadline - performance.now();
    this.deadlines.set(
      client,
      setTimeout(() => void client.end(), timeLeft),
    );
    return client;
  }
}

const reloadSafe = globalThis as typeof globalThis & { learnherePool?: Pool };

function createPool(): Pool {
  const pool = new TimeLimitedPool({
    connectionString: getEnv().DATABASE_URL,
    connectionTimeoutMillis: connectionTimeLimitMs,
    idleTimeoutMillis: 5000,
    max: 5,
    application_name: "learnhere",
  });
  pool.on("error", (error) => {
    console.error(`An idle database connection was lost${describeDatabaseErrorCode(error)}`);
  });
  attachDatabasePool(pool);
  return pool;
}

export function getPool(): Pool {
  return (reloadSafe.learnherePool ??= createPool());
}

function createDb() {
  return postgres({ contract: contractFromJson<Contract>(contractJson), pg: getPool() });
}

let db: ReturnType<typeof createDb> | undefined;

export function getDb(): ReturnType<typeof createDb> {
  return (db ??= createDb());
}
