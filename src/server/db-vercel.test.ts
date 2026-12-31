import { attachDatabasePool } from "@vercel/functions";
import { afterEach, expect, test, vi } from "vitest";
import { getPool } from "./db";

vi.mock("@vercel/functions", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

test("the pool is attached once, and outside Vercel that adds no warning and no timer", async () => {
  const warn = vi.spyOn(console, "warn");
  const setTimer = vi.spyOn(globalThis, "setTimeout");
  const pool = getPool();
  const again = getPool();
  await pool.query("SELECT 1");
  const timerDelays = setTimer.mock.calls.map(([, delay]) => delay);

  expect(again).toBe(pool);
  expect(vi.mocked(attachDatabasePool).mock.calls).toEqual([[pool]]);
  expect(warn).not.toHaveBeenCalled();
  expect(timerDelays).not.toContain(5100);
  await pool.end();
});
