import { assertMigrationsCommitted } from "./assert-committed.ts";
import { migrateWithConfirmation } from "./migrate-with-confirmation.ts";
import { parseEnvironment } from "./neon-database.ts";
import { runCommand } from "./run-command.ts";
import { runOnNeon } from "./run-on-neon.ts";

await runCommand(async () => {
  const environment = parseEnvironment(process.argv[2]);
  assertMigrationsCommitted(process.cwd());
  return runOnNeon(environment, (url, terminal) =>
    migrateWithConfirmation(url, environment, terminal),
  );
});
