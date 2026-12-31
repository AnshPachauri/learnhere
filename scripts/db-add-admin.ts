import { addAdmin } from "./add-admin.ts";
import { readAdminArguments } from "./admin-arguments.ts";
import { assertLocalDatabase, readDatabaseUrl } from "./local-database.ts";
import { runCommand } from "./run-command.ts";

await runCommand(async () => {
  const url = readDatabaseUrl();
  assertLocalDatabase(url);
  const usage = 'npm run db:add-admin -- <email> "<name>" [--promote]';
  return addAdmin(url, readAdminArguments(process.argv.slice(2), usage));
});
