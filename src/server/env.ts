import "server-only";
import { parseEnv, type Env } from "./parse-env";

export function getEnv(): Env {
  return parseEnv(process.env);
}
