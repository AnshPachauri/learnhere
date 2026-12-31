import { setTimeout as wait } from "node:timers/promises";
import type { Pool } from "pg";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startSilentPostgres } from "../../tests/helpers/silent-postgres";

const testTimeLimit = 8000;
let openPool: Pool | undefined;
let silentDatabase: Awaited<ReturnType<typeof startSilentPostgres>> | undefined;

async function loadDb() {
  const { getDb, getPool } = await import("./db");
  openPool = getPool();
  const db = getDb();
  const sleep = (seconds: number) =>
    db.raw.sql`SELECT 1 AS answer FROM pg_sleep(${seconds})`
      .returnsRow({ answer: "pg/int4@1" })
      .build();
  const backendPid = db.raw.sql`SELECT pg_backend_pid() AS pid`
    .returnsRow({ pid: "pg/int4@1" })
    .build();
  return { db, pool: openPool, sleep, backendPid };
}

async function loadSilentDb() {
  const database = await startSilentPostgres("after login");
  silentDatabase = database;
  vi.stubEnv("DATABASE_URL", `postgresql://someone:secret@127.0.0.1:${database.port}/silent`);
  return { ...(await loadDb()), database };
}

async function expectFailureAtTheLimit(work: PromiseLike<unknown>) {
  const startedAt = performance.now();
  const outcome = await Promise.race([
    work.then(
      () => "succeeded",
      () => "failed",
    ),
    wait(5400, "still running after 5.4 seconds"),
  ]);
  expect(outcome).toBe("failed");
  expect(performance.now() - startedAt).toBeGreaterThan(4900);
}

beforeEach(() => {
  vi.stubGlobal("learnherePool", undefined);
});

afterEach(async () => {
  silentDatabase?.stop();
  silentDatabase = undefined;
  await openPool?.end();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

test(
  "a query on a silent database fails at the limit and its connection is closed",
  async () => {
    const { db, pool, sleep, database } = await loadSilentDb();

    await expectFailureAtTheLimit(db.query(sleep(0)));

    expect(pool.totalCount).toBe(0);
    await vi.waitFor(() => expect(database.openConnections()).toBe(0));
  },
  testTimeLimit,
);

test(
  "a transaction on a silent database fails at the limit and its connection is closed",
  async () => {
    const { db, pool, sleep, database } = await loadSilentDb();

    await expectFailureAtTheLimit(db.transaction(async (tx) => await tx.query(sleep(0))));

    expect(pool.totalCount).toBe(0);
    await vi.waitFor(() => expect(database.openConnections()).toBe(0));
  },
  testTimeLimit,
);

test(
  "short queries in one transaction share one limit",
  async () => {
    const { db, sleep } = await loadDb();

    await expectFailureAtTheLimit(
      db.transaction(async (tx) => {
        await tx.query(sleep(3));
        await tx.query(sleep(3));
      }),
    );
  },
  testTimeLimit,
);

test(
  "a slow query fails at the limit and the next query works",
  async () => {
    const { db, sleep } = await loadDb();

    await expectFailureAtTheLimit(db.query(sleep(8)));

    expect(await db.query(sleep(0))).toEqual([{ answer: 1 }]);
  },
  testTimeLimit,
);

test(
  "waiting for a free connection counts towards the limit",
  async () => {
    const { db, pool, sleep } = await loadDb();
    const firstFive = Promise.allSettled(Array.from({ length: 5 }, () => db.query(sleep(2.5))));
    await vi.waitFor(() => expect(pool.totalCount).toBe(5));

    await expectFailureAtTheLimit(db.query(sleep(8)));

    expect((await firstFive).map(({ status }) => status)).toEqual(Array(5).fill("fulfilled"));
  },
  testTimeLimit,
);

test(
  "a connection in regular use outlives the limit",
  async () => {
    const { db, backendPid } = await loadDb();
    const [first] = await db.query(backendPid);

    for (let use = 0; use < 7; use += 1) {
      await wait(800);
      expect(await db.query(backendPid)).toEqual([first]);
    }
  },
  testTimeLimit,
);
