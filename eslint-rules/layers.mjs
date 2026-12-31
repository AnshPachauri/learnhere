import { dirname, relative, resolve } from "node:path";

const useService = "Call a service from src/server/services.";
const useRepository = "Call a repository from src/server/repositories.";

const helpers = ["server helpers", ["shared"], "Move this code into a service."];
const layers = [
  ["app", ["components", "server/http", "server/services", "shared"], useService],
  ["components", ["shared"], "Pass the data in as props, and put shared types in src/shared."],
  ["server/http", ["shared", "server helpers"], "Do this in the route that uses the wrapper."],
  [
    "server/services",
    ["server/repositories", "server/ai", "shared", "server helpers"],
    useRepository,
  ],
  ["server/ai", ["server/repositories", "shared", "server helpers"], useRepository],
  [
    "server/repositories",
    ["server/db.ts", "shared", "server helpers"],
    "Leave this service call to the service.",
  ],
  ["server/prisma", [], "Change contract.prisma and run npm run contract:emit."],
  ["server/db.ts", ["server/prisma", "server helpers"], "Put queries in a repository."],
  ["shared", [], "Take the value as an argument."],
  ["instrumentation.ts", ["server helpers"], "Put startup work in a server helper."],
];
const packages = [
  ["Prisma or pg", /^(@prisma\/|(prisma|pg)([/-]|$))/, ["server/db.ts", "server/repositories"]],
  ["the Claude SDK", /^@anthropic-ai\//, ["server/ai"], "Use runAI() from src/server/ai."],
];

const label = (name) => (name === "server helpers" ? name : `src/${name}`);

function layerOf(path) {
  const isIn = ([name]) => [path, `${path}.ts`].includes(name) || path.startsWith(`${name}/`);
  return layers.find(isIn) ?? (/^server\/[^/]+$/.test(path) ? helpers : undefined);
}

function findProblem([layer, may, instead], file, path, src) {
  if (typeof path !== "string") return "Write a plain text path, so its layer can be checked.";
  if (/^([@~#]\/|[~#/]|src\/)/.test(path)) return `Write "${path}" as a relative path.`;
  if (!path.startsWith(".")) {
    const [name, , only, useThis] = packages.find(([, pattern]) => pattern.test(path)) ?? [];
    if (!name || only.includes(layer)) return null;
    return `${label(layer)} may not import ${name}. ${useThis ?? instead}`;
  }
  const [target] = layerOf(relative(src, resolve(dirname(file), path))) ?? [];
  if (!target) return `"${path}" is not in any layer. See the table in docs/hld/README.md.`;
  if (target === layer || may.includes(target)) return null;
  return `${label(layer)} may not import ${label(target)}. ${instead}`;
}

const rule = {
  meta: { type: "problem", schema: [] },
  create({ cwd, filename, report }) {
    const src = resolve(cwd, "src");
    const layer = layerOf(relative(src, filename));
    const check = (node, source) => {
      const message = source && findProblem(layer, filename, source.value, src);
      if (message) report({ node, message });
    };
    if (!layer) {
      const message = "This file is not in any layer. See the table in docs/hld/README.md.";
      return { Program: (node) => report({ node, message }) };
    }
    return {
      ":matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType)":
        (node) => check(node, node.source),
      TSExternalModuleReference: (node) => check(node, node.expression),
      "CallExpression[callee.name='require']": (node) => check(node, node.arguments[0]),
    };
  },
};

export default rule;
