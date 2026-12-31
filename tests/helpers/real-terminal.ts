import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const typist = resolve("tests/helpers/type-in-terminal.py");
const limitMs = 20_000;

type Step = { after: string; type: string };

export function runInRealTerminal(input: string[], steps: Step[], cwd = process.cwd()) {
  const command = JSON.stringify([process.execPath, ...input]);
  const { status, stdout, stderr } = spawnSync(
    "python3",
    [typist, command, JSON.stringify(steps)],
    {
      cwd,
      encoding: "utf8",
      env: { ...process.env, DATABASE_URL: "postgresql://nobody@localhost:1/nothing" },
      timeout: limitMs,
    },
  );
  return { status, output: `${stdout}${stderr}` };
}
