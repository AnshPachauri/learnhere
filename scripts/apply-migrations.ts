import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { connect } from "./connect.ts";

const run = promisify(execFile);
const migrate = ["--no-install", "prisma", "db", "migrate", "--no-advance-ref", "--no-interactive"];

function outputOf(error: unknown): string {
  if (!(error instanceof Error)) return "";
  if (!("stdout" in error && "stderr" in error)) return error.message;
  return `${error.stdout}${error.stderr}`.trim();
}

export async function applyMigrations(url: string): Promise<void> {
  const lockHolder = await connect(url);
  try {
    await lockHolder.query("SELECT pg_advisory_lock(hashtext('learnhere.migrations'))");
    await run("npx", migrate, { env: { ...process.env, DATABASE_URL: url, DO_NOT_TRACK: "1" } });
  } catch (error) {
    throw new Error(`The migrations were not applied.\n${outputOf(error)}`);
  } finally {
    await lockHolder.end();
  }
}
