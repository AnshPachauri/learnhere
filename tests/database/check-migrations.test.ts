import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const cliTimeoutMs = 30_000;
const checkScript = resolve("scripts/check-migrations.ts");
const migrationName = readdirSync("migrations/app").find((name) => name.endsWith("_add_users"));
const withoutNetwork =
  "--permission --allow-fs-read=* --allow-fs-write=* --allow-child-process --allow-worker --allow-addons --allow-wasi";

let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "learnhere-migrations-"));
  for (const path of ["prisma.config.ts", "package.json", "src/server/prisma", "migrations"]) {
    cpSync(path, join(project, path), { recursive: true });
  }
  symlinkSync(resolve("node_modules"), join(project, "node_modules"));
});

afterEach(() => rmSync(project, { recursive: true, force: true }));

function run(command: string, input: string[]) {
  const { status, stdout, stderr } = spawnSync(command, input, {
    cwd: project,
    encoding: "utf8",
    env: {
      ...process.env,
      DATABASE_URL: "postgresql://learnhere:learnhere@localhost:1/learnhere",
      DO_NOT_TRACK: "1",
      NODE_NO_WARNINGS: "1",
      NODE_OPTIONS: withoutNetwork,
    },
  });
  return { status, output: stdout + stderr };
}

function edit(path: string, change: (text: string) => string): void {
  const file = join(project, path);
  const before = readFileSync(file, "utf8");
  const after = change(before);
  expect(after).not.toBe(before);
  writeFileSync(file, after);
}

const checkMigrations = () => run(process.execPath, [checkScript]);

function runPrisma(...input: string[]): void {
  const { status, output } = run("npx", ["--no-install", "prisma", ...input, "--no-interactive"]);
  expect(status, output).toBe(0);
}

function addNickname(): void {
  edit("src/server/prisma/contract.prisma", (text) =>
    text.replace("  name      String\n", "  name      String\n  nickname  String?\n"),
  );
  runPrisma("contract", "emit");
}

test(
  "passes without a database or network when the newest migration matches the contract",
  () => {
    const { status, output } = checkMigrations();

    expect(status, output).toBe(0);
  },
  cliTimeoutMs,
);

test(
  "fails when the contract changed without a migration",
  () => {
    edit("src/server/prisma/contract.json", (text) =>
      text.replace(/("storageHash": ")[0-9a-f]{64}/, `$1${"0".repeat(64)}`),
    );

    const { status, output } = checkMigrations();

    expect(output).toContain("migration plan");
    expect(status).toBe(1);
  },
  cliTimeoutMs,
);

test(
  "passes when a second migration continues from the first",
  () => {
    addNickname();
    runPrisma("migration", "plan", "--from", String(migrationName), "--name", "add_nickname");

    const { status, output } = checkMigrations();

    expect(output).toContain("add_nickname");
    expect(status).toBe(0);
  },
  cliTimeoutMs,
);

test(
  "fails when two migrations are both the newest",
  () => {
    addNickname();
    runPrisma("migration", "plan", "--from", "@empty", "--name", "other");

    const { status, output } = checkMigrations();

    expect(output).toMatch(/newest/i);
    expect(status).toBe(1);
  },
  cliTimeoutMs,
);

test(
  "fails when the SQL of a migration was edited by hand",
  () => {
    edit(`migrations/app/${migrationName}/ops.json`, (text) =>
      text.replace("DEFAULT 'USER'", "DEFAULT 'ADMIN'"),
    );

    const { status, output } = checkMigrations();

    expect(output).toContain(migrationName);
    expect(status).toBe(1);
  },
  cliTimeoutMs,
);

test("fails when there is no migration at all", () => {
  rmSync(join(project, "migrations"), { recursive: true });

  const { status, output } = checkMigrations();

  expect(output).toMatch(/no migration/i);
  expect(status).toBe(1);
});
