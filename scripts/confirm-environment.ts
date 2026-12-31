import type { NeonEnvironment } from "./neon-database.ts";
import type { Terminal } from "./terminal.ts";

export function describePlace(url: string): string {
  const { hostname, pathname } = new URL(url);
  return `\nHost:      ${hostname}\nDatabase:  ${pathname.slice(1)}`;
}

export async function confirmEnvironment(
  environment: NeonEnvironment,
  terminal: Terminal,
): Promise<void> {
  terminal.print("");
  const typed = await terminal.ask(`Type ${environment} to continue: `);
  if (typed !== environment) throw new Error(`That is not "${environment}". Nothing was changed.`);
}
