import { parseArgs } from "node:util";
import { addAdmin } from "./add-admin.ts";
import { assertLocalDatabase, readDatabaseUrl } from "./local-database.ts";
import { runCommand } from "./run-command.ts";

await runCommand(async () => {
  const url = readDatabaseUrl();
  assertLocalDatabase(url);
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { promote: { type: "boolean", default: false } },
  });
  const [email, name, ...extra] = positionals;
  if (!email || !name || extra.length) {
    throw new Error('Use: npm run db:add-admin -- <email> "<name>" [--promote]');
  }
  return addAdmin(url, { email, name, promote: values.promote });
});
