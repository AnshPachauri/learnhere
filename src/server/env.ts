import "server-only";
import { parseEnv, type Env } from "./parse-env";

export function isLocalDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}

export function getEnv(): Env {
  return parseEnv(process.env);
}
