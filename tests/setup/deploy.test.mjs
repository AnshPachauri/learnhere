import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(`${root}/${file}`, "utf8"));

const pooledHost = "ep-example-123-pooler.ap-southeast-1.aws.neon.tech";

function checkDeployEnv(databaseUrl, vercelEnv) {
  const env = { ...process.env, DATABASE_URL: databaseUrl, VERCEL_ENV: vercelEnv };
  for (const name of ["DATABASE_URL", "VERCEL_ENV"]) if (env[name] === undefined) delete env[name];
  const result = spawnSync(process.execPath, ["scripts/check-deploy-env.mjs"], { cwd: root, env, encoding: "utf8" });
  return { status: result.status, output: result.stdout + result.stderr };
}

function assertRefused({ status, output }, problem) {
  assert.equal(status, 1);
  assert.ok(output.includes(problem), output);
  assert.ok(!output.includes("marker-secret"), output);
}

for (const environment of ["preview", "production"]) {
  test(`the deploy check passes for ${environment} with its own pooled database and prints nothing`, () => {
    const url = `postgresql://someone:password@${pooledHost}/learnhere_${environment}?sslmode=verify-full&channel_binding=require`;
    assert.deepEqual(checkDeployEnv(url, environment), { status: 0, output: "" });
  });
}

for (const [name, value, problem] of [
  ["missing", undefined, "DATABASE_URL is missing"],
  ["empty", "", "DATABASE_URL is empty"],
  ["for another kind of database", "mysql://someone:marker-secret@localhost/learnhere_preview", "DATABASE_URL must start with"],
  ["without a host", "postgresql:///marker-secret?sslmode=verify-full", "DATABASE_URL has no host"],
  ["for this computer", "postgresql://someone:marker-secret@localhost:5433/learnhere_preview?sslmode=verify-full", "DATABASE_URL points to this computer"],
  ["for 127.0.0.1", "postgresql://someone:marker-secret@127.0.0.1/learnhere_preview?sslmode=verify-full", "DATABASE_URL points to this computer"],
  ["without encryption", "postgresql://marker-secret:password@db.example/learnhere_preview?sslmode=disable", "DATABASE_URL must contain sslmode=verify-full"],
  ["silent about encryption", "postgresql://marker-secret:password@db.example/learnhere_preview", "DATABASE_URL must contain sslmode=verify-full"],
  ["set twice for encryption", "postgresql://marker-secret:password@db.example/learnhere_preview?sslmode=verify-full&sslmode=disable", "DATABASE_URL must contain sslmode=verify-full"],
  ["not a valid URL", "postgresql://someone:marker-secret@localhost:bad/learnhere_preview", "DATABASE_URL is not a valid URL"],
]) {
  test(`the deploy check fails when the variable is ${name}, without printing it`, () => {
    assertRefused(checkDeployEnv(value, "preview"), problem);
  });
}

for (const [environment, database] of [
  ["preview", "learnhere_production"],
  ["production", "learnhere_preview"],
  ["production", "learnhere"],
]) {
  test(`the deploy check fails for ${environment} with the database ${database}, without printing the string`, () => {
    const result = checkDeployEnv(`postgresql://marker-secret:password@${pooledHost}/${database}?sslmode=verify-full`, environment);
    assertRefused(result, `learnhere_${environment}`);
    assert.ok(!result.output.includes(pooledHost), result.output);
  });
}

for (const [name, vercelEnv, problem] of [
  ["missing", undefined, "System Environment Variables"],
  ["development", "development", "VERCEL_ENV"],
]) {
  test(`the deploy check fails when VERCEL_ENV is ${name}`, () => {
    const url = `postgresql://marker-secret:password@${pooledHost}/learnhere_preview?sslmode=verify-full`;
    assertRefused(checkDeployEnv(url, vercelEnv), problem);
  });
}

test("the Neon commands have their names in package.json", () => {
  const { scripts } = readJson("package.json");
  assert.equal(scripts["db:migrate:neon"], "node scripts/db-migrate-neon.ts");
  assert.equal(scripts["db:add-admin:neon"], "node scripts/db-add-admin-neon.ts");
});

test("the Vercel build checks the variables first, and the normal build does not", () => {
  const { scripts } = readJson("package.json");
  assert.equal(readJson("vercel.json").buildCommand, "npm run build:vercel");
  assert.equal(scripts["build:vercel"], "node scripts/check-deploy-env.mjs && npm run build");
  assert.equal(scripts.build, "next build");
});

test("functions run in Singapore, next to the database", () => {
  assert.deepEqual(readJson("vercel.json").regions, ["sin1"]);
});
