import { describeDatabaseErrorCode } from "../database-error-code";
import { pingDatabase } from "../repositories/health-repository";

export type Health = { status: "ok"; db: "up" } | { status: "error"; db: "down" };

export async function checkHealth(): Promise<Health> {
  try {
    await pingDatabase();
    return { status: "ok", db: "up" };
  } catch (error) {
    console.error(`Health check: the database is unreachable${describeDatabaseErrorCode(error)}`);
    return { status: "error", db: "down" };
  }
}
