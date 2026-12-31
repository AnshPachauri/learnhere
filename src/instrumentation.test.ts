import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { register } from "./instrumentation";

const printed = vi.fn();
const exit = vi.fn();

beforeEach(() => {
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.spyOn(console, "error").mockImplementation(printed);
  vi.spyOn(process, "exit").mockImplementation(exit as never);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  printed.mockReset();
  exit.mockReset();
});

test("a bad variable stops the app and is named, without its value", async () => {
  vi.stubEnv("DATABASE_URL", "mysql://someone:marker-secret@host/db");
  await register();

  expect(exit.mock.calls).toEqual([[1]]);
  expect(printed.mock.calls).toEqual([[expect.stringContaining("DATABASE_URL must start with")]]);
  expect(printed.mock.calls.join()).not.toContain("marker-secret");
});

test("good variables let the app start quietly", async () => {
  await register();

  expect(exit).not.toHaveBeenCalled();
  expect(printed).not.toHaveBeenCalled();
});

test("the check runs only in the Node.js runtime", async () => {
  vi.stubEnv("NEXT_RUNTIME", "edge");
  vi.stubEnv("DATABASE_URL", "");
  await register();

  expect(exit).not.toHaveBeenCalled();
});
