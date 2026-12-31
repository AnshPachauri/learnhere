import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems } from "./lint-helper.mjs";

const lint = (file, code) => findProblems("learnhere/layers", file, code);

const page = "src/app/notes/page.tsx";
const component = "src/components/note-list.tsx";
const wrapper = "src/server/http/api-route.ts";
const service = "src/server/services/notes.ts";
const ai = "src/server/ai/run-ai.ts";
const repository = "src/server/repositories/notes.ts";
const db = "src/server/db.ts";
const contract = "src/server/prisma/extra.ts";
const helper = "src/server/env.ts";
const shared = "src/shared/notes.ts";
const startup = "src/instrumentation.ts";

const refused = [
  [page, `import { getDb } from "../../server/db";`, "src/app may not import src/server/db.ts", "service"],
  [page, `import { x } from "../../server/repositories/notes";`, "src/app may not import src/server/repositories", "service"],
  [page, `import { x } from "../../server/ai/run-ai";`, "src/app may not import src/server/ai", "service"],
  [page, `import { x } from "../../server/env";`, "src/app may not import server helpers", "service"],
  [page, `import postgres from "@prisma/orm-postgres/runtime";`, "src/app may not import Prisma or pg", "service"],
  [component, `import { x } from "../server/services/notes";`, "src/components may not import src/server/services", "props"],
  [component, `import { x } from "../app/notes/page";`, "src/components may not import src/app", "props"],
  [wrapper, `import { getPool } from "../db";`, "src/server/http may not import src/server/db.ts", "route"],
  [wrapper, `import { x } from "../services/notes";`, "src/server/http may not import src/server/services", "route"],
  [service, `import { getDb } from "../db";`, "src/server/services may not import src/server/db.ts", "repository"],
  [service, `import { Pool } from "pg";`, "src/server/services may not import Prisma or pg", "repository"],
  [service, `import Claude from "@anthropic-ai/sdk";`, "src/server/services may not import the Claude SDK", "runAI()"],
  [ai, `import { x } from "../services/notes";`, "src/server/ai may not import src/server/services", "repository"],
  [ai, `import { getDb } from "../db";`, "src/server/ai may not import src/server/db.ts", "repository"],
  [repository, `import { x } from "../services/notes";`, "src/server/repositories may not import src/server/services", "service call"],
  [repository, `import Claude from "@anthropic-ai/sdk";`, "src/server/repositories may not import the Claude SDK", "runAI()"],
  [db, `import { x } from "./repositories/notes";`, "src/server/db.ts may not import src/server/repositories", "repository"],
  [contract, `import { getDb } from "../db";`, "src/server/prisma may not import src/server/db.ts", "contract.prisma"],
  [helper, `import { x } from "./services/notes";`, "server helpers may not import src/server/services", "service"],
  [helper, `import { getPool } from "./db";`, "server helpers may not import src/server/db.ts", "service"],
  [shared, `import { getEnv } from "../server/env";`, "src/shared may not import server helpers", "argument"],
  [startup, `import { x } from "./server/services/notes";`, "src/instrumentation.ts may not import src/server/services", "server helper"],
  [startup, `import { getDb } from "./server/db";`, "src/instrumentation.ts may not import src/server/db.ts", "server helper"],
];

const allowed = [
  [page, `import { x } from "../../components/note-list";`],
  [page, `import { x } from "../layout";`],
  ["src/app/api/notes/route.ts", `import { apiRoute } from "../../../server/http/api-route";`],
  [page, `import { x } from "../../server/services/notes";`],
  [page, `import { x } from "../../shared/notes";`],
  [page, `import { redirect } from "next/navigation";`],
  [component, `import { x } from "../shared/notes";`],
  [component, `import { x } from "./button";`],
  [wrapper, `import { x } from "../env";`],
  [wrapper, `import { x } from "../../shared/api-error";`],
  [service, `import { x } from "../repositories/notes";`],
  [service, `import { runAI } from "../ai/run-ai";`],
  [service, `import { x } from "../safe-error-code";`],
  [ai, `import Claude from "@anthropic-ai/sdk";`],
  [ai, `import { x } from "../repositories/ai-results";`],
  [repository, `import { getDb } from "../db";`],
  [repository, `import type { Pool } from "pg";`],
  [db, `import postgres from "@prisma/orm-postgres/runtime";`],
  [db, `import { getEnv } from "./env";`],
  [db, `import contract from "./prisma/contract.json" with { type: "json" };`],
  [contract, `import contract from "./contract.json";`],
  [helper, `import { x } from "../shared/notes";`],
  [helper, `import { z } from "zod";`],
  [shared, `import { x } from "./error-codes";`],
  [startup, `export const x = () => import("./server/check-env-at-startup");`],
];

const importForms = [
  ["a type import", (path) => `import type { X } from "${path}"; export type Y = X;`],
  ["an inline type import", (path) => `import { type X } from "${path}"; export type Y = X;`],
  ["a type query", (path) => `export type Y = import("${path}").X;`],
  ["typeof import", (path) => `export type Y = typeof import("${path}");`],
  ["a side-effect import", (path) => `import "${path}";`],
  ["a dynamic import", (path) => `export const load = () => import("${path}");`],
  ["a re-export", (path) => `export { x } from "${path}";`],
  ["a type re-export", (path) => `export type { X } from "${path}";`],
  ["a re-export of everything", (path) => `export * from "${path}";`],
  ["require()", (path) => `export const x = require("${path}");`],
  ["import = require()", (path) => `import x = require("${path}"); export { x };`],
  ["an import with a file extension", (path) => `import { x } from "${path}.ts";`],
  ["an import with a detour", (path) => `import { x } from "./../notes/${path}";`],
  ["an import with lint switched off", (path) => `// eslint-disable-next-line\nimport { x } from "${path}";`],
  ["a file with lint switched off", (path) => `/* eslint-disable */\nimport { x } from "${path}";`],
];

for (const [file, code, problem, instead] of refused) {
  test(`refuses in ${file}: ${code}`, async () => {
    const [message, ...others] = await lint(file, code);
    assert.ok(message?.startsWith(`${problem}. `), message);
    assert.ok(message.slice(problem.length).includes(instead), message);
    assert.deepEqual(others, []);
  });
}

for (const [file, code] of allowed) {
  test(`allows in ${file}: ${code}`, async () => assert.deepEqual(await lint(file, code), []));
}

for (const [form, write] of importForms) {
  test(`refuses ${form} of db.ts in a page`, async () => {
    assert.match((await lint(page, write("../../server/db"))).join(), /may not import src\/server\/db\.ts/);
  });
  test(`allows ${form} of a service in a page`, async () => {
    assert.deepEqual(await lint(page, write("../../server/services/notes")), []);
  });
}

for (const code of [
  `const path = "../../server/db"; export const load = () => import(path);`,
  "export const load = (name: string) => import(`../../server/${name}`);",
]) {
  test(`refuses a path it cannot read: ${code}`, async () => {
    assert.match((await lint(page, code)).join(), /plain text path/);
  });
}

for (const path of ["@/server/db", "~/server/db", "#db", "src/server/db", "/src/server/db"]) {
  test(`refuses the short path ${path}`, async () => {
    assert.match((await lint(page, `import { x } from "${path}";`)).join(), /relative path/);
  });
}

for (const file of ["src/misc/thing.ts", "src/server/misc/thing.ts", "src/thing.ts"]) {
  test(`refuses a file in no layer: ${file}`, async () => {
    assert.match((await lint(file, "export const x = 1;")).join(), /not in any layer/);
  });
}

test("refuses importing a file in no layer", async () => {
  assert.match((await lint(page, `import { x } from "../../../tests/helpers/a";`)).join(), /not in any layer/);
});

test("leaves test files alone", async () => {
  const code = `import { getPool } from "../../server/db"; import { Client } from "pg";`;
  assert.deepEqual(await lint("src/app/notes/page.test.tsx", code), []);
});
