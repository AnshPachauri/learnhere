import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { assertMigrationsCommitted } from "../../scripts/assert-committed";
import { commitEverything, git } from "../helpers/git-repository";

const migration = "migrations/app/ops.json";
const contract = "src/server/prisma/contract.prisma";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "learnhere-committed-"));
  mkdirSync(join(folder, "migrations/app"), { recursive: true });
  mkdirSync(join(folder, "src/server/prisma"), { recursive: true });
  for (const file of [migration, contract, "README.md"]) write(file, "first");
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

function write(file: string, text: string): void {
  writeFileSync(join(folder, file), text);
}

test("accepts committed migrations, also when other files changed", () => {
  commitEverything(folder);
  write("README.md", "second");
  write("src/server/new.ts", "new");

  expect(() => assertMigrationsCommitted(folder)).not.toThrow();
});

test.each([migration, contract])("refuses an unstaged and a staged change in %s", (file) => {
  commitEverything(folder);
  write(file, "second");
  expect(() => assertMigrationsCommitted(folder)).toThrow(/commit/i);

  git(folder, "add", file);
  expect(() => assertMigrationsCommitted(folder)).toThrow(/commit/i);
});

test.each(["migrations/app/new.json", "src/server/prisma/new.json"])(
  "refuses the untracked file %s, also when Git is set to hide untracked files",
  (file) => {
    commitEverything(folder);
    git(folder, "config", "status.showUntrackedFiles", "no");
    write(file, "new");

    expect(() => assertMigrationsCommitted(folder)).toThrow(/commit/i);
  },
);

test("refuses a folder that is not a Git repository", () => {
  expect(() => assertMigrationsCommitted(folder)).toThrow(/git/i);
});
