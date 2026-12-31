import { InvalidEnvError, parseEnv } from "../src/server/parse-env.ts";

try {
  parseEnv(process.env);
} catch (error) {
  if (!(error instanceof InvalidEnvError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
