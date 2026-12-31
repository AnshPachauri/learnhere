import { inspect } from "node:util";
import { describe, expect, test } from "vitest";
import { InvalidEnvError, parseEnv } from "./parse-env";

function captureError(source: Record<string, string | undefined>): InvalidEnvError {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof InvalidEnvError) return error;
    throw error;
  }
  throw new Error("parseEnv accepted a bad value");
}

describe("parseEnv", () => {
  test.each(["postgresql://user:password@localhost:5433/db", "postgres://localhost/db"])(
    "accepts %s and returns only the variables the app uses",
    (url) => {
      expect(parseEnv({ DATABASE_URL: url, HOME: "/home/someone" })).toEqual({ DATABASE_URL: url });
    },
  );

  test.each([
    ["missing", undefined, "- DATABASE_URL is missing"],
    ["empty", "", "- DATABASE_URL is empty"],
    ["only spaces", "   ", "- DATABASE_URL is empty"],
    [
      "for another database",
      "mysql://localhost/db",
      "- DATABASE_URL must start with postgresql:// or postgres://",
    ],
    ["not a URL", "localhost", "- DATABASE_URL must start with postgresql:// or postgres://"],
    ["without a host", "postgresql:///db", "- DATABASE_URL has no host"],
    ["only a scheme", "postgresql://", "- DATABASE_URL has no host"],
    ["a broken URL", "postgresql://localhost:bad/db", "- DATABASE_URL is not a valid URL"],
  ])("refuses a value that is %s", (_case, value, problem) => {
    expect(captureError({ DATABASE_URL: value }).message).toBe(
      `The app cannot start. Fix these environment variables:\n${problem}`,
    );
  });

  test.each([
    "mysql://user:marker-secret@host/db",
    "postgresql://user:marker-secret@localhost:bad/db",
  ])("never reveals the value: %s", (url) => {
    const error = captureError({ DATABASE_URL: url });
    const everything = [
      error.message,
      error.stack,
      inspect(error, { depth: Infinity, showHidden: true }),
    ].join("\n");

    expect(error.message).toContain("DATABASE_URL");
    expect(everything).not.toContain("marker-secret");
  });
});
