import { inspect } from "node:util";
import { Client } from "pg";
import { afterEach, expect, test, vi } from "vitest";
import {
  assertNeonDatabase,
  parseEnvironment,
  type NeonEnvironment,
} from "../../scripts/neon-database";

const login = "marker-user:password";
const host = "ep-example-123.ap-southeast-1.aws.neon.tech";
const base = `postgresql://${login}@${host}/learnhere_preview`;
const good = `${base}?sslmode=verify-full`;
const local = "postgresql://marker-user:marker-secret@localhost:5433/learnhere_preview";
const secrets = /marker-user|marker-secret|password/;

afterEach(() => {
  vi.restoreAllMocks();
});

test("knows exactly two environments", () => {
  expect(parseEnvironment("preview")).toBe("preview");
  expect(parseEnvironment("production")).toBe("production");
});

test.each([undefined, "", "prod", "Production", " preview"])(
  "refuses %j as an environment and names both",
  (value) => {
    expect(() => parseEnvironment(value)).toThrow(/preview.*production/s);
  },
);

test.each<[NeonEnvironment, string]>([
  ["preview", good],
  ["preview", `${good}&channel_binding=require`],
  ["preview", `postgres://${login}@${host}:5432/learnhere_preview?sslmode=verify-full`],
  ["production", good.replace("_preview", "_production")],
])("accepts a direct string for %s: %s", (environment, url) => {
  expect(() => assertNeonDatabase(url, environment)).not.toThrow();
});

test.each<[string, NeonEnvironment, string, RegExp]>([
  ["the preview string for production", "production", good, /learnhere_production/],
  [
    "the production string for preview",
    "preview",
    good.replace("_preview", "_production"),
    /learnhere_preview/,
  ],
  [
    "a pooled host",
    "preview",
    good.replace("-123", "-123-pooler"),
    /pooled.*direct|direct.*pooled/is,
  ],
  ["no sslmode", "preview", base, /sslmode=verify-full/],
  ["a weaker sslmode", "preview", `${base}?sslmode=require`, /sslmode=verify-full/],
  ["sslmode twice", "preview", `${good}&sslmode=disable`, /sslmode=verify-full/],
  ["a host in the parameters", "preview", `${good}&host=localhost`, /parameter/i],
  ["options in the parameters", "preview", `${good}&options=-csearch_path%3Dx`, /parameter/i],
  ["a weaker channel_binding", "preview", `${good}&channel_binding=disable`, /channel_binding/],
  ["this computer", "preview", `${local}?sslmode=verify-full`, /neon\.tech/],
  [
    "a host that only contains Neon's name",
    "preview",
    good.replace(host, "x.neon.tech.evil.example"),
    /neon\.tech/,
  ],
  ["a host that only ends like Neon", "preview", good.replace(host, "evilneon.tech"), /neon\.tech/],
  ["another port", "preview", good.replace(host, `${host}:6543`), /port|5432/i],
  ["another protocol", "preview", good.replace("postgresql:", "mysql:"), /postgres/],
  ["text that is not an address", "preview", good.replace(host, `${host}:port`), /valid/i],
])("refuses %s without connecting or showing the login", (_case, environment, url, reason) => {
  const connect = vi.spyOn(Client.prototype, "connect").mockImplementation(() => undefined);
  let refusal: unknown;
  try {
    assertNeonDatabase(url, environment);
  } catch (error) {
    refusal = error;
  }

  expect(refusal).toBeInstanceOf(Error);
  expect(String(refusal)).toMatch(reason);
  expect(inspect(refusal)).not.toMatch(secrets);
  expect(connect).not.toHaveBeenCalled();
});
