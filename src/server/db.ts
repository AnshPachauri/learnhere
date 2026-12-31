import "server-only";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { describeDatabaseErrorCode } from "./database-error-code";
import { getEnv } from "./env";
import type { Contract } from "./prisma/contract.d";
import contractJson from "./prisma/contract.json" with { type: "json" };

export const connectionTimeLimitMs = 3000;

const reloadSafe = globalThis as typeof globalThis & { learnherePool?: Pool };

function createPool(): Pool {
  const pool = new Pool({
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
