import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const paths = ["prisma.config.ts", "package.json", "src/server", "migrations", "scripts"];

export function copyProject(): string {
  const project = mkdtempSync(join(tmpdir(), "learnhere-project-"));
  for (const path of paths) cpSync(path, join(project, path), { recursive: true });
  symlinkSync(resolve("node_modules"), join(project, "node_modules"));
  return project;
}

export function addNicknameToContract(project: string): void {
  const file = join(project, "src/server/prisma/contract.prisma");
  const before = readFileSync(file, "utf8");
  const after = before.replace("  name      String\n", "  name      String\n  nickname  String?\n");
  if (after === before) throw new Error("The User model has no plain name field to build on");
  writeFileSync(file, after);
}
