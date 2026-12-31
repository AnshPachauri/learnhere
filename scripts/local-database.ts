import { existsSync } from "node:fs";

const localHosts = ["localhost:5433", "127.0.0.1:5433"];
const protocols = ["postgres:", "postgresql:"];
const databases = ["learnhere", "learnhere_test"];
const localEnvFile = ".env.local";

export function readDatabaseUrl(): string {
  if (existsSync(localEnvFile)) process.loadEnvFile(localEnvFile);
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing");
  return process.env.DATABASE_URL;
}

export function assertLocalDatabase(url: string, names = databases): void {
  const wanted = `Only the local database is allowed: ${localHosts[0]}/${names.join(" or ")}, without URL parameters.`;
  if (!URL.canParse(url)) throw new Error(`${wanted} This address is not valid.`);

  const { protocol, host, pathname, search } = new URL(url);
  const isLocal =
    protocols.includes(protocol) &&
    localHosts.includes(host) &&
    names.some((name) => pathname === `/${name}`) &&
    search === "";
  if (isLocal) return;
  throw new Error(`${wanted} This address is ${host}${pathname}${search && " with parameters"}.`);
}
