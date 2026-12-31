import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems } from "./lint-helper.mjs";

for (const file of ["app/api/zz/route.js", "app/yy/page.jsx", "server/services/a.mjs", "server/services/a.cjs", "server/services/a.mts", "server/services/a.cts"]) {
  test(`refuses src/${file}, because the other rules only read .ts and .tsx`, async () => {
    assert.match((await findProblems("no-restricted-syntax", `src/${file}`, "export const x = 1;")).join(), /\.ts or \.tsx/);
  });
}

const envRules = ["no-restricted-properties", "no-restricted-imports"];
const lintEnv = async (file, code) =>
  (await Promise.all(envRules.map((rule) => findProblems(rule, file, code)))).flat().join();

for (const code of [
  "export const a = process.env.A;",
  "export const { env } = process;",
  "export const a = globalThis.process.env.A;",
  "export const a = global.process.env.A;",
  `import { env } from "node:process"; export const a = env.A;`,
  `import settings from "process"; export const a = settings.env.A;`,
]) {
  test(`refuses reading variables with: ${code}`, async () => {
    assert.match(await lintEnv("src/server/services/notes.ts", code), /getEnv\(\)/);
  });
}

for (const file of ["src/server/env.ts", "src/instrumentation.ts"]) {
  test(`allows process.env in ${file}`, async () => assert.equal(await lintEnv(file, "export const a = process.env.A;"), ""));
}
