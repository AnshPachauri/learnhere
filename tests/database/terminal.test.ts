import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vitest";
import { runInRealTerminal } from "../helpers/real-terminal";

const terminalModule = JSON.stringify(pathToFileURL(resolve("scripts/terminal.ts")).href);
const loadTerminal = `const { openTerminal } = await import(${terminalModule});`;
const asModule = (code: string) => ["--input-type=module", "-e", `${loadTerminal}\n${code}`];

test("hidden input is received but never shown, and a normal question works after it", () => {
  const { status, output } = runInRealTerminal(
    asModule(`
      const terminal = openTerminal();
      const secret = await terminal.askHidden("Paste the string: ");
      const name = await terminal.ask("Type the name: ");
      terminal.print("reversed " + [...secret].reverse().join("") + ", name " + name + ".");
    `),
    [
      { after: "Paste the string: ", type: "marker-secret" },
      { after: "Type the name: ", type: "production" },
    ],
  );

  expect(output).toContain("reversed terces-rekram, name production.");
  expect(output).not.toMatch(/marker|secret/);
  const eraseLine = "\u001b[0J";
  expect(output.split(eraseLine).at(-1)).toContain("Type the name: ");
  expect(status).toBe(0);
}, 25_000);

test("Ctrl+C during hidden input stops with a clear message", () => {
  const { output } = runInRealTerminal(
    asModule(`
      const stopped = await openTerminal().askHidden("Paste: ").catch(({ message }) => message);
      console.log("answer: " + stopped.trim());
    `),
    [{ after: "Paste: ", type: "marker\u0003" }],
  );

  expect(output).toContain("answer: Stopped. Nothing was changed.");
  expect(output).not.toContain("marker");
}, 25_000);

test.each(["stdin", "stdout"])(
  "refuses to open when only %s is a terminal",
  (stream) => {
    const { stdout, stderr } = spawnSync(
      process.execPath,
      asModule(`
        Object.defineProperty(process.${stream}, "isTTY", { value: true });
        try {
          openTerminal();
        } catch (error) {
          console.log("refused: " + error.message);
        }
      `),
      { encoding: "utf8", input: "", timeout: 10_000 },
    );

    expect(stdout + stderr).toMatch(/^refused: .*terminal/i);
  },
  15_000,
);
