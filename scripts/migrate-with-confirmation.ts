import { isDeepStrictEqual } from "node:util";
import { applyMigrations } from "./apply-migrations.ts";
import { confirmEnvironment, describePlace } from "./confirm-environment.ts";
import type { NeonEnvironment } from "./neon-database.ts";
import { readWaitingMigrations } from "./read-waiting-migrations.ts";
import type { Terminal } from "./terminal.ts";

export async function migrateWithConfirmation(
  url: string,
  environment: NeonEnvironment,
  terminal: Terminal,
): Promise<string> {
  terminal.print(describePlace(url));
  const shown = await readWaitingMigrations(url);
  if (shown.length === 0) return "Nothing is waiting. Every migration is already applied.";
  for (const { name, sql } of shown) terminal.print(`\nWaiting:   ${name}\n\n${sql}`);

  await confirmEnvironment(environment, terminal);
  await applyMigrations(url, async () => {
    if (isDeepStrictEqual(await readWaitingMigrations(url), shown)) return;
    throw new Error("The waiting migrations changed while you were typing. Run it again.");
  });
  return `Applied to ${environment}: ${shown.map(({ name }) => name).join(", ")}`;
}
