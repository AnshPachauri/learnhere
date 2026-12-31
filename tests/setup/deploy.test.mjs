import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(`${root}/${file}`, "utf8"));

function checkDeployEnv(databaseUrl) {
  const env = { ...process.env, DATABASE_URL: databaseUrl };
  if (databaseUrl === undefined) delete env.DATABASE_URL;
  const result = spawnSync(process.execPath, ["scripts/check-deploy-env.mjs"], { cwd: root, env, encoding: "utf8" });
  return { status: result.status, output: result.stdout + result.stderr };
}

test("the deploy check passes with a valid variable and prints nothing", () => {
  assert.deepEqual(checkDeployEnv("postgresql://someone:password@db.example/db?sslmode=verify-full&channel_binding=require"), { status: 0, output: "" });
});

for (const [name, value, problem] of [
  ["missing", undefined, "DATABASE_URL is missing"],
  ["empty", "", "DATABASE_URL is empty"],
  ["for another database", "mysql://someone:marker-secret@localhost/db", "DATABASE_URL must start with"],
  ["without a host", "postgresql:///marker-secret?sslmode=verify-full", "DATABASE_URL has no host"],
  ["for this computer", "postgresql://someone:marker-secret@localhost:5433/db?sslmode=verify-full", "DATABASE_URL points to this computer"],
  ["for 127.0.0.1", "postgresql://someone:marker-secret@127.0.0.1/db?sslmode=verify-full", "DATABASE_URL points to this computer"],
  ["without encryption", "postgresql://marker-secret:password@db.example/db?sslmode=disable", "DATABASE_URL must contain sslmode=verify-full"],
  ["silent about encryption", "postgresql://marker-secret:password@db.example/db", "DATABASE_URL must contain sslmode=verify-full"],
  ["set twice for encryption", "postgresql://marker-secret:password@db.example/db?sslmode=verify-full&sslmode=disable", "DATABASE_URL must contain sslmode=verify-full"],
  ["not a valid URL", "postgresql://someone:marker-secret@localhost:bad/db", "DATABASE_URL is not a valid URL"],
]) {
  test(`the deploy check fails when the variable is ${name}, without printing it`, () => {
    const { status, output } = checkDeployEnv(value);
    assert.equal(status, 1);
    assert.ok(output.includes(problem), output);
    assert.ok(!output.includes("marker-secret"), output);
  });
}

test("the Vercel build checks the variables first, and the normal build does not", () => {
  const { scripts } = readJson("package.json");
  assert.equal(readJson("vercel.json").buildCommand, "npm run build:vercel");
  assert.equal(scripts["build:vercel"], "node scripts/check-deploy-env.mjs && npm run build");
  assert.equal(scripts.build, "next build");
});

test("functions run in Singapore, next to the database", () => {
  assert.deepEqual(readJson("vercel.json").regions, ["sin1"]);
});
