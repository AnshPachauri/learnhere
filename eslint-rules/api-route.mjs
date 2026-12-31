import { dirname, relative, resolve } from "node:path";

const methods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
const wrapperFile = "src/server/http/api-route";
const useWrapper = `Build every handler with apiRoute from ${wrapperFile}.`;

function patternFor(folder) {
  const parts = folder.split("/").filter((part) => part && !/^\(.*\)$/.test(part));
  return `/${parts.join("/")}`;
}

function exportsAllMethods(pattern) {
  const names = pattern.properties?.map(({ key, value }) => key?.name === value?.name && key?.name);
  return names?.length === methods.length && methods.every((method) => names.includes(method));
}

function exportedNames({ declaration, specifiers }) {
  if (declaration?.type !== "VariableDeclaration") {
    return [
      declaration?.id?.name,
      ...specifiers.map(({ exported }) => exported.name ?? exported.value),
    ];
  }
  return declaration.declarations
    .filter(({ init }) => init?.callee?.name !== "apiRoute")
    .flatMap(({ id }) => id.name ?? id.properties?.map(({ value }) => value?.name));
}

const rule = {
  meta: { type: "problem", schema: [] },
  create({ cwd, filename, report }) {
    const folder = dirname(filename);
    const expected = patternFor(relative(resolve(cwd, "src/app"), folder));
    const isWrapper = ({ source }) =>
      relative(cwd, resolve(folder, source.value)).replace(/\.ts$/, "") === wrapperFile;
    let importsWrapper = false;
    let usesWrapper = false;
    return {
      "ImportDeclaration:has(ImportSpecifier[local.name='apiRoute'])": (node) => {
        importsWrapper = isWrapper(node);
      },
      ExportAllDeclaration: (node) => report({ node, message: useWrapper }),
      ExportNamedDeclaration(node) {
        if (exportedNames(node).some((name) => methods.includes(name)))
          report({ node, message: useWrapper });
      },
      "ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[init.callee.name='apiRoute']":
        (node) => {
          usesWrapper = true;
          if (!exportsAllMethods(node.id))
            report({
              node,
              message: `Export all seven methods from apiRoute: ${methods.join(", ")}.`,
            });
          const [pattern] = node.init.arguments;
          if (pattern?.value !== expected)
            report({
              node: pattern ?? node,
              message: `The route pattern must be "${expected}", to match the folder of this file.`,
            });
        },
      "Program:exit": (node) => {
        if (!importsWrapper || !usesWrapper) report({ node, message: useWrapper });
      },
    };
  },
};

export default rule;
