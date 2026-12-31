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
  assert.deepEqual(checkDeployEnv("postgresql://someone:password@localhost/db"), { status: 0, output: "" });
});

for (const [name, value, problem] of [
  ["missing", undefined, "DATABASE_URL is missing"],
  ["empty", "", "DATABASE_URL is empty"],
  ["for another database", "mysql://someone:marker-secret@localhost/db", "DATABASE_URL must start with"],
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
