import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems } from "./lint-helper.mjs";

const lint = (file, code) => findProblems("learnhere/api-route", file, code);

const methods = "{ GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS }";
const file = "src/app/api/notes/route.ts";
const wrapperImport = (depth) => `import { apiRoute } from "${"../".repeat(depth)}server/http/api-route";\n`;
const route = (pattern, depth = 3) =>
  `${wrapperImport(depth)}export const ${methods} = apiRoute("${pattern}", {});`;

const allowed = [
  [file, route("/api/notes")],
  ["src/app/api/notes/[id]/route.ts", route("/api/notes/[id]", 4)],
  ["src/app/api/[[...path]]/route.ts", route("/api/[[...path]]")],
  ["src/app/api/(private)/notes/route.ts", route("/api/notes", 4)],
  [file, `${route("/api/notes")}\nexport const dynamic = "force-dynamic";`],
  ["src/app/api/notes/format.ts", "export function GET() { return new Response(); }"],
  ["src/app/api/notes/route.test.ts", "export function GET() { return new Response(); }"],
];

const refused = [
  ["a pattern for another folder", route("/api/note"), /must be "\/api\/notes"/],
  ["a pattern that is not plain text", route("/api/notes").replace(`"/api/notes"`, "path"), /must be "\/api\/notes"/],
  ["a plain handler", "export function GET() { return new Response(); }", /apiRoute/],
  ["a handler in a constant", "export const POST = async () => new Response();", /apiRoute/],
  ["a handler from another file", `export { GET } from "./handler";`, /apiRoute/],
  ["a renamed handler", "const x = () => new Response(); export { x as DELETE };", /apiRoute/],
  ["everything from another file", `export * from "./handler";`, /apiRoute/],
  ["a plain handler beside the wrapper", `${route("/api/notes").replace("DELETE, ", "")}\nexport function DELETE() { return new Response(); }`, /apiRoute/],
  ["a missing method", route("/api/notes").replace("PATCH, ", ""), /all seven methods/],
  ["a swapped method", route("/api/notes").replace("POST, PUT,", "POST: PUT, PUT: POST,"), /all seven methods/],
  ["a wrapper of its own", `const apiRoute = (path: string, x: object) => x as never;\nexport const ${methods} = apiRoute("/api/notes", {});`, /src\/server\/http\/api-route/],
  ["no handler at all", "export const dynamic = 'force-dynamic';", /apiRoute/],
];

for (const [path, code] of allowed) {
  test(`allows ${path}: ${code.split("\n").at(-1)}`, async () => assert.deepEqual(await lint(path, code), []));
}

for (const [name, code, reason] of refused) {
  test(`refuses ${name}`, async () => assert.match((await lint(file, code)).join(), reason));
}

test("refuses a handler outside /api too", async () => {
  assert.match((await lint("src/app/feed/route.ts", "export function GET() {}")).join(), /apiRoute/);
});
