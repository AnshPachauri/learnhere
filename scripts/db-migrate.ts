import { applyMigrations } from "./apply-migrations.ts";
import { assertLocalDatabase, readDatabaseUrl } from "./local-database.ts";
import { runCommand } from "./run-command.ts";

await runCommand(async () => {
  const url = readDatabaseUrl();
  assertLocalDatabase(url);
  await applyMigrations(url);
  return `Every migration is applied to ${new URL(url).host}${new URL(url).pathname}.`;
});
