import { connect } from "./connect.ts";
import { hideSecrets } from "./hide-secrets.ts";
import { runPrisma } from "./run-prisma.ts";

export async function applyMigrations(
  url: string,
  checkBeforeApplying: () => Promise<void> = async () => undefined,
): Promise<void> {
  const lockHolder = await connect(url);
  try {
    await lockHolder.query("SELECT pg_advisory_lock(hashtext('learnhere.migrations'))");
    await checkBeforeApplying();
    await runPrisma(url, ["db", "migrate", "--no-advance-ref"]);
  } catch (error) {
    const reason = error instanceof Error ? hideSecrets(error.message, url) : "";
    throw new Error(`The migrations were not applied.\n${reason}`);
  } finally {
    await lockHolder.end();
  }
}
