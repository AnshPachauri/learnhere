import { addAdminWithConfirmation } from "./add-admin-with-confirmation.ts";
import { readAdminArguments } from "./admin-arguments.ts";
import { parseEnvironment } from "./neon-database.ts";
import { runCommand } from "./run-command.ts";
import { runOnNeon } from "./run-on-neon.ts";

await runCommand(async () => {
  const [name, ...rest] = process.argv.slice(2);
  const environment = parseEnvironment(name);
  const input = readAdminArguments(
    rest,
    `npm run db:add-admin:neon -- ${environment} <email> "<name>" [--promote]`,
  );
  return runOnNeon(environment, (url, terminal) =>
    addAdminWithConfirmation(url, environment, input, terminal),
  );
});
