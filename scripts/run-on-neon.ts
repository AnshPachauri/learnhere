import { hideSecrets } from "./hide-secrets.ts";
import { assertNeonDatabase, type NeonEnvironment } from "./neon-database.ts";
import { openTerminal, type Terminal } from "./terminal.ts";

export async function runOnNeon(
  environment: NeonEnvironment,
  work: (url: string, terminal: Terminal) => Promise<string>,
): Promise<string> {
  const terminal = openTerminal();
  const question = `Paste the direct string for ${environment} (hidden): `;
  const url = (await terminal.askHidden(question)).trim();
  assertNeonDatabase(url, environment);
  try {
    return await work(url, terminal);
  } catch (error) {
    throw new Error(error instanceof Error ? hideSecrets(error.message, url) : "It failed");
  }
}
