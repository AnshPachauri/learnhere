import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { logUnexpectedError } from "./log-unexpected-error";

const where = { requestId: "id-1", method: "GET", route: "/api/things" };
const realFile = `${process.cwd()}/src/server/env.ts:9:9`;
const printed: unknown[][] = [];

beforeEach(() => {
  printed.length = 0;
  vi.spyOn(console, "error").mockImplementation((...parts: unknown[]) => {
    printed.push(parts);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function logged(error: unknown) {
  logUnexpectedError(error, where);
  expect(printed).toHaveLength(1);
  const line = String(printed[0]?.[0]);
  expect(line).not.toContain("\n");
  return { line, entry: JSON.parse(line) };
}

const withCode = (error: Error, code: unknown) => Object.assign(error, { code });

describe("logUnexpectedError", () => {
  test("logs where it happened, the type, the code and the place in our code", () => {
    const { entry } = logged(withCode(new TypeError("marker-secret"), "ECONNREFUSED"));

    expect(entry).toMatchObject({ ...where, type: "TypeError", code: "ECONNREFUSED" });
    expect(entry.at[0]).toMatch(/^src\/server\/http\/log-unexpected-error\.test\.ts:\d+:\d+$/);
  });

  test.each([
    ["one fake line", `x\n    at marker-secret (${realFile})`],
    ["many fake lines", `marker-secret\n    at ${realFile}\n    at a (${realFile})\nend`],
    ["a fake line at the end", `marker-secret\n    at ${realFile}`],
    ["Windows line ends", `marker-secret\r\n    at ${realFile}\r\n`],
    ["only a fake line", `\n    at marker-secret (${realFile})`],
  ])("never logs a message with %s", (_case, message) => {
    const { line, entry } = logged(new Error(message));

    expect(line).not.toMatch(/marker-secret|server\/env\.ts/);
    expect(entry.at[0]).toContain("log-unexpected-error.test.ts");
  });

  test("logs no places when the message was changed after the error was made", () => {
    const error = new Error(`first\n    at marker-secret (${realFile})`);
    expect(error.stack).toContain("marker-secret");
    error.message = "second";

    expect(logged(error).entry.at).toEqual([]);
  });

  test("logs the type and code of every cause, never the message", () => {
    const root = withCode(new RangeError(`marker-root\n    at x (${realFile})`), "57P01");
    const middle = new Error("marker-middle", { cause: root });
    const { line, entry } = logged(new Error("marker-top", { cause: middle }));

    expect(entry.causes).toEqual([{ type: "Error" }, { type: "RangeError", code: "57P01" }]);
    expect(line).not.toMatch(/marker|server\/env\.ts/);
  });

  test("logs the type and code of every error inside an AggregateError", () => {
    const { line, entry } = logged(
      new AggregateError(
        [withCode(new Error("marker-one"), "ECONNREFUSED"), "marker-two"],
        "marker-all",
      ),
    );

    expect(entry.type).toBe("AggregateError");
    expect(entry.causes).toEqual([{ type: "Error", code: "ECONNREFUSED" }, { type: "string" }]);
    expect(line).not.toContain("marker");
  });

  test("stops on causes that point at each other", () => {
    const first = new Error("a");
    const second = new Error("b", { cause: first });
    first.cause = second;

    expect(logged(first).entry.causes).toEqual([{ type: "Error" }]);
  });

  test("drops a type or code that could carry text", () => {
    const error = withCode(new Error("x"), "marker secret");
    error.name = "marker secret\nline";

    expect(logged(error).entry).toMatchObject({ type: "Error" });
    expect(JSON.stringify(printed)).not.toContain("marker");
  });

  test("also prints the full error in local development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const error = new Error("full message");
    logUnexpectedError(error, where);

    expect(printed).toHaveLength(2);
    expect(printed[1]).toEqual([error]);
  });

  test.each(["production", "test", "", "staging", undefined])(
    "prints only the safe line when NODE_ENV is %s",
    (mode) => {
      vi.stubEnv("NODE_ENV", mode);
      expect(logged(new Error("marker-secret")).line).not.toContain("marker-secret");
    },
  );
});
