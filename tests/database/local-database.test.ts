import { spawnSync } from "node:child_process";
import { inspect } from "node:util";
import { expect, test } from "vitest";
import { assertLocalDatabase } from "../../scripts/local-database";

const localServer = "localhost:5433";
const login = "marker-user:marker-secret";
const local = `postgresql://${login}@${localServer}/learnhere`;
const secrets = /marker-user|marker-secret|password/;

test.each([
  `postgresql://${login}@localhost:5433/learnhere`,
  `postgresql://${login}@localhost:5433/learnhere_test`,
  `postgresql://${login}@127.0.0.1:5433/learnhere`,
  `postgres://${login}@127.0.0.1:5433/learnhere_test`,
])("accepts %s", (url) => {
  expect(() => assertLocalDatabase(url)).not.toThrow();
});

test("accepts only the database names it is given", () => {
  expect(() => assertLocalDatabase(local, ["learnhere_test"])).toThrow("learnhere");
  expect(() => assertLocalDatabase(`${local}_test`, ["learnhere_test"])).not.toThrow();
});

test.each([
  [
    "a Neon host",
    "postgresql://marker-user:password@ep-example-123.ap-southeast-1.aws.neon.tech/learnhere",
  ],
  ["a host hidden in the query", `${local}?host=ep-example-123.neon.tech`],
  ["an address hidden in the query", `${local}?hostaddr=192.0.2.1`],
  ["any other parameter", `${local}?sslmode=disable`],
  ["another port", `postgresql://${login}@localhost:5432/learnhere`],
  ["no port", `postgresql://${login}@localhost/learnhere`],
  ["another database, as through a tunnel", `${local}_production`],
  ["a host that only looks local", `postgresql://${localServer}@evil.example:5433/learnhere`],
  ["a socket", `socket://${login}@${localServer}/learnhere`],
  ["text that is not an address", `postgresql://${login}@localhost:port/learnhere`],
])("refuses %s without showing the login", (_case, url) => {
  let refusal: unknown;
  try {
    assertLocalDatabase(url);
  } catch (error) {
    refusal = error;
  }

  expect(refusal).toBeInstanceOf(Error);
  expect(inspect(refusal)).not.toMatch(secrets);
});

test.each([
  ["db:migrate", []],
  ["db:add-admin", ["--", "anna@gmail.com", "Anna"]],
])("npm run %s refuses a hidden host with one clear message", (script, input) => {
  const run = spawnSync("npm", ["run", "--silent", script, ...input], {
    encoding: "utf8",
    env: { ...process.env, DATABASE_URL: `${local}?host=127.0.0.1&port=1` },
  });
  const output = run.stdout + run.stderr;

  expect(output).toMatch(/\blocal/i);
  expect(output).not.toMatch(secrets);
  expect(output).not.toMatch(/^\s+at /m);
  expect(run.status).toBe(1);
});
