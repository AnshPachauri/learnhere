import { getEnv } from "./env";
import { InvalidEnvError } from "./parse-env";

export function checkEnvAtStartup(): void {
  try {
    getEnv();
  } catch (error) {
    if (!(error instanceof InvalidEnvError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}
