import { parseArgs } from "node:util";
import type { AdminInput } from "./add-admin.ts";

export function readAdminArguments(args: string[], usage: string): AdminInput {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { promote: { type: "boolean", default: false } },
  });
  const [email, name, ...extra] = positionals;
  if (!email || !name || extra.length) throw new Error(`Use: ${usage}`);
  return { email, name, promote: values.promote };
}
