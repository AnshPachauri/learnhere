import { addAdmin, alreadyAdmin, needsPromote, parseAdmin, type AdminInput } from "./add-admin.ts";
import { confirmEnvironment, describePlace } from "./confirm-environment.ts";
import { connect } from "./connect.ts";
import type { NeonEnvironment } from "./neon-database.ts";
import type { Terminal } from "./terminal.ts";

async function readRole(url: string, email: string): Promise<string | undefined> {
  const client = await connect(url);
  try {
    const table = await client.query("SELECT to_regclass('public.users') IS NOT NULL AS found");
    if (!table.rows[0]?.found) {
      throw new Error("There is no users table yet. Run the migrations first.");
    }
    const { rows } = await client.query("SELECT role FROM users WHERE email = $1", [email]);
    return rows[0]?.role;
  } finally {
    await client.end();
  }
}

export async function addAdminWithConfirmation(
  url: string,
  environment: NeonEnvironment,
  input: AdminInput,
  terminal: Terminal,
): Promise<string> {
  const admin = parseAdmin(input);
  terminal.print(describePlace(url));

  const role = await readRole(url, admin.email);
  if (role === "ADMIN") return alreadyAdmin(admin.email);
  if (role === "USER" && !admin.promote) throw new Error(needsPromote(admin.email));
  terminal.print(
    role === "USER"
      ? `\n${admin.email} is a USER and will become an admin.`
      : `\n${admin.email} will be added as an admin.`,
  );

  await confirmEnvironment(environment, terminal);
  return addAdmin(url, admin);
}
