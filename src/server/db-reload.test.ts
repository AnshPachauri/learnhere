import { expect, test, vi } from "vitest";

test("a hot reload keeps the same pool and builds a new Prisma client around it", async () => {
  const before = await import("./db");
  const poolBefore = before.getPool();
  const clientBefore = before.getDb();

  vi.resetModules();
  const after = await import("./db");

  expect(after.getPool()).toBe(poolBefore);
  expect(after.getDb()).not.toBe(clientBefore);
  await poolBefore.end();
});
