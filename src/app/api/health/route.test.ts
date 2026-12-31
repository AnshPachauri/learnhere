import { Client, type Pool } from "pg";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getEnv } from "../../../server/env";
import { startSilentPostgres } from "../../../../tests/helpers/silent-postgres";

const timeLimitWithMargin = 3400;
const logged: string[] = [];
let openPool: Pool | undefined;

async function loadApp(databaseUrl?: string) {
  if (databaseUrl) vi.stubEnv("DATABASE_URL", databaseUrl);
  const { getPool } = await import("../../../server/db");
  const { GET } = await import("./route");
  openPool = getPool();
  const callHealth = () => GET(new Request("http://localhost/api/health"));
  return { callHealth, pool: openPool };
}

async function timed<T>(work: Promise<T>) {
  const startedAt = performance.now();
  const result = await work;
  return { result, took: performance.now() - startedAt };
}

beforeEach(() => {
  logged.length = 0;
  vi.stubGlobal("learnherePool", undefined);
  for (const level of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...parts: unknown[]) => {
      logged.push(parts.map(String).join(" "));
    });
  }
});

afterEach(async () => {
  await openPool?.end();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("GET /api/health", () => {
  test("says the database is up and is never cached", async () => {
    const { callHealth } = await loadApp();
    const response = await callHealth();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", db: "up" });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  test("reuses its connection and gives it back", async () => {
    const { callHealth, pool } = await loadApp();
    await callHealth();
    await callHealth();

    expect(pool.totalCount).toBe(1);
    expect(pool.idleCount).toBe(1);
  });

  test("recovers when the database drops its idle connection, and no other connection is touched", async () => {
    const { callHealth, pool } = await loadApp();
    await callHealth();
    const own = await pool.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    expect(pool.totalCount).toBe(1);
    const bystander = new Client({
      connectionString: getEnv().DATABASE_URL,
      application_name: "learnhere",
    });
    bystander.on("error", () => undefined);
    await bystander.connect();
    const dropped = new Promise((resolve) => pool.once("error", resolve));

    await bystander.query("SELECT pg_terminate_backend($1)", [own.rows[0]?.pid]);
    await dropped;

    expect((await callHealth()).status).toBe(200);
    expect((await bystander.query("SELECT 1 AS alive")).rows).toEqual([{ alive: 1 }]);
    await bystander.end();
  });

  test.each([
    ["the port is closed", "postgresql://someone:marker-secret@localhost:1/hidden-db"],
    [
      "the password is wrong",
      "postgresql://learnhere:marker-secret@localhost:5433/learnhere_test?application_name=hidden-db",
    ],
  ])("hides every detail when %s", async (_case, url) => {
    const { callHealth } = await loadApp(url);
    const response = await callHealth();
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(JSON.parse(body)).toEqual({ status: "error", db: "down" });
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatch(/^Health check: the database is unreachable( \(\w+\))?$/);
  });

  test.each(["the start", "after login", "after a slow login"] as const)(
    "20 calls to a database that is silent from %s share one connection, finish in 3 seconds and leave nothing open",
    async (silentFrom) => {
      const database = await startSilentPostgres(silentFrom);
      const { callHealth, pool } = await loadApp(
        `postgresql://someone:marker-secret@127.0.0.1:${database.port}/hidden-db`,
      );

      const { result, took } = await timed(Promise.all(Array.from({ length: 20 }, callHealth)));

      expect(result.map((response) => response.status)).toEqual(Array(20).fill(503));
      expect(took).toBeLessThan(timeLimitWithMargin);
      expect(database.acceptedConnections()).toBe(1);
      expect(pool.totalCount).toBe(0);
      expect(pool.waitingCount).toBe(0);
      await vi.waitFor(() => expect(database.openConnections()).toBe(0));
      expect(logged.join("\n")).not.toMatch(/marker-secret|someone|hidden-db|127\.0\.0\.1/);
      database.stop();
    },
    10_000,
  );
});
