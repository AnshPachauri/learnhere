import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { commitEverything } from "../helpers/git-repository";
import { copyProject } from "../helpers/project-copy";
import { runInRealTerminal } from "../helpers/real-terminal";

const commands = [
  ["db-migrate-neon", []],
  ["db-add-admin-neon", ["anna@gmail.com", "Anna"]],
] as const;
const limitMs = 25_000;
const stackTrace = /^\s+at /m;

let project: string;

beforeAll(() => {
  project = copyProject();
  commitEverything(project);
});

afterAll(() => rmSync(project, { recursive: true, force: true }));

function runWithoutTerminal(command: string, input: string[]) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [`scripts/${command}.ts`, ...input],
    {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, DATABASE_URL: "postgresql://nobody@localhost:1/nothing" },
      input: "",
      timeout: 10_000,
    },
  );
  return { status, output: stdout + stderr };
}

test.each(commands)("%s refuses to run outside a terminal", (command, input) => {
  const { status, output } = runWithoutTerminal(command, ["preview", ...input]);

  expect(output).toMatch(/terminal/i);
  expect(output).not.toMatch(stackTrace);
  expect(status).toBe(1);
});

test.each(
  commands.flatMap(([command, input]) => [
    [command, "a wrong environment", ["staging", ...input]] as const,
    [command, "no environment", []] as const,
  ]),
)("%s with %s names both environments", (command, _case, input) => {
  const { status, output } = runWithoutTerminal(command, [...input]);

  expect(output).toMatch(/preview.*production/s);
  expect(output).not.toMatch(stackTrace);
  expect(status).toBe(1);
});

test.each(commands)(
  "%s hides the pasted string and refuses one that is not for Neon",
  (command, input) => {
    const pasted = "postgresql://marker-user:marker-secret@localhost:1/learnhere_preview";

    const { status, output } = runInRealTerminal(
      [`scripts/${command}.ts`, "preview", ...input],
      [{ after: "direct", type: pasted }],
      project,
    );

    expect(output).toMatch(/neon\.tech/);
    expect(output).not.toMatch(/marker-user|marker-secret/);
    expect(output).not.toMatch(stackTrace);
    expect(status).toBe(1);
  },
  limitMs,
);

test(
  "db-migrate-neon refuses uncommitted migrations before asking for the string",
  () => {
    const file = join(project, "migrations/app/uncommitted.json");
    writeFileSync(file, "{}");
    try {
      const { status, output } = runInRealTerminal(
        ["scripts/db-migrate-neon.ts", "preview"],
        [],
        project,
      );

      expect(output).toMatch(/commit/i);
      expect(output).not.toMatch(stackTrace);
      expect(status).toBe(1);
    } finally {
      rmSync(file);
    }
  },
  limitMs,
);
