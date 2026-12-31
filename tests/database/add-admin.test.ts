import { afterAll, beforeAll, expect, test } from "vitest";
import { addAdmin } from "../../scripts/add-admin";
import { applyMigrations } from "../../scripts/apply-migrations";
import { createThrowawayDatabase, waitUntilWaiting } from "../helpers/throwaway-database";

const closedPort = "postgresql://learnhere:learnhere@localhost:1/learnhere_test";

let database: Awaited<ReturnType<typeof createThrowawayDatabase>>;

beforeAll(async () => {
  database = await createThrowawayDatabase();
  await applyMigrations(database.url);
}, 30_000);

afterAll(() => database?.drop());

async function savePerson(email: string, role: string) {
  const { rows } = await database.client.query(
    "INSERT INTO users (email, name, role) VALUES ($1, 'First Name', $2) RETURNING *",
    [email, role],
  );
  return rows[0];
}

async function findPeople(email: string) {
  return (await database.client.query("SELECT * FROM users WHERE lower(email) = $1", [email])).rows;
}

test("a new email becomes an admin, saved without capitals or outer spaces", async () => {
  const message = await addAdmin(database.url, {
    email: "  New.Admin@Gmail.com ",
    name: "New Admin",
    promote: false,
  });

  expect(await findPeople("new.admin@gmail.com")).toMatchObject([
    { email: "new.admin@gmail.com", name: "New Admin", role: "ADMIN", googleId: null },
  ]);
  expect(message).toContain("new.admin@gmail.com");
  expect(message).toMatch(/exactly match.*Google account/is);
  expect(message).toMatch(/dots/i);
});

test("someone who is already an admin is left as they are", async () => {
  const saved = await savePerson("already@gmail.com", "ADMIN");

  const message = await addAdmin(database.url, {
    email: "already@gmail.com",
    name: "Second Name",
    promote: false,
  });

  expect(message).toMatch(/already an admin/i);
  expect(await findPeople("already@gmail.com")).toEqual([saved]);
});

test("an existing USER is refused without --promote", async () => {
  const saved = await savePerson("user@gmail.com", "USER");
  const input = { email: "user@gmail.com", name: "Second Name", promote: false };

  await expect(addAdmin(database.url, input)).rejects.toThrow("--promote");

  expect(await findPeople("user@gmail.com")).toEqual([saved]);
});

test("an existing USER becomes an admin with --promote and keeps their name", async () => {
  const saved = await savePerson("promoted@gmail.com", "USER");

  await addAdmin(database.url, { email: "promoted@gmail.com", name: "Second Name", promote: true });

  expect(await findPeople("promoted@gmail.com")).toEqual([{ ...saved, role: "ADMIN" }]);
});

test.each([
  ["an email with a space inside", "an na@gmail.com", "Anna", /email/i],
  ["text that is not an email", "anna", "Anna", /email/i],
  ["an empty name", "anna@gmail.com", "", /name/i],
  ["a blank name", "anna@gmail.com", "   ", /name/i],
])("refuses %s before connecting", async (_case, email, name, reason) => {
  await expect(addAdmin(closedPort, { email, name, promote: false })).rejects.toThrow(reason);
});

test.each([
  ["warns", "anna@school.example", true],
  ["warns", "anna@notgmail.com", true],
  ["does not warn", "anna@gmail.com", false],
])("%s about Google Workspace for %s", async (_case, email, warned) => {
  const message = await addAdmin(database.url, { email, name: "Anna", promote: false });

  expect(await findPeople(email)).toMatchObject([{ role: "ADMIN" }]);
  expect(/Google Workspace/i.test(message)).toBe(warned);
});

test("two commands at the same moment add one admin", async () => {
  const { client, url } = database;
  const input = { email: "twice@gmail.com", name: "Twice", promote: false };
  await client.query("BEGIN");
  await client.query("LOCK TABLE users IN ACCESS EXCLUSIVE MODE");
  const runs = Promise.allSettled([addAdmin(url, input), addAdmin(url, input)]);
  try {
    await waitUntilWaiting(client, 2);
  } finally {
    await client.query("ROLLBACK");
    await runs;
  }

  const answers = (await runs).map((run) =>
    run.status === "fulfilled" ? run.value : String(run.reason),
  );
  const repeated = answers.filter((answer) => /already an admin/i.test(answer));
  const added = answers.filter((answer) => /\badded\b/i.test(answer) && !repeated.includes(answer));
  expect([added.length, repeated.length], answers.join("\n")).toEqual([1, 1]);
  expect(await findPeople("twice@gmail.com")).toMatchObject([{ role: "ADMIN" }]);
}, 20_000);
