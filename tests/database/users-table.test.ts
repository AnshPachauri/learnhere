import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { applyMigrations } from "../../scripts/apply-migrations";
import { createThrowawayDatabase } from "../helpers/throwaway-database";

type Person = { email: string; name: string; googleId: string | null; role: string };

const anna: Person = { email: "anna@gmail.com", name: "Anna", googleId: "google-1", role: "USER" };
const ben: Person = { email: "ben@gmail.com", name: "Ben", googleId: "google-2", role: "USER" };

let database: Awaited<ReturnType<typeof createThrowawayDatabase>>;

function insert({ email, name, googleId, role }: Person) {
  return database.client.query(
    'INSERT INTO users (email, name, "googleId", role) VALUES ($1, $2, $3, $4)',
    [email, name, googleId, role],
  );
}

beforeAll(async () => {
  database = await createThrowawayDatabase();
  await applyMigrations(database.url);
}, 30_000);

afterAll(() => database?.drop());

beforeEach(async () => {
  await database.client.query("BEGIN");
  await insert(anna);
});

afterEach(() => database.client.query("ROLLBACK"));

test.each<[string, Partial<Person>, string]>([
  ["an email that is already used", { email: anna.email }, "users_email_key"],
  ["an email with capitals", { email: "Ben@gmail.com" }, "users_email_normalized"],
  ["an email with a space", { email: "ben @gmail.com" }, "users_email_normalized"],
  ["an email with a tab", { email: "ben@gmail.com\t" }, "users_email_normalized"],
  ["an empty email", { email: "" }, "users_email_normalized"],
  ["a googleId that is already used", { googleId: anna.googleId }, "users_googleId_key"],
  ["an empty googleId", { googleId: "" }, "users_google_id_not_empty"],
  ["an empty name", { name: "" }, "users_name_not_empty"],
  ["a blank name", { name: "   " }, "users_name_not_empty"],
  ["a name that is only a tab", { name: "\t" }, "users_name_not_empty"],
  ["an unknown role", { role: "ROOT" }, "users_role_check"],
  ["a role in lowercase", { role: "admin" }, "users_role_check"],
])("the database refuses %s", async (_case, change, constraint) => {
  await expect(insert({ ...ben, ...change })).rejects.toMatchObject({
    constraint: expect.stringMatching(new RegExp(`^${constraint}`)),
  });
});

test("two people without a googleId are allowed, and the role is USER by default", async () => {
  const { rows } = await database.client.query(
    `INSERT INTO users (email, name) VALUES ('ben@gmail.com', 'Ben'), ('cleo@gmail.com', 'Cleo')
     RETURNING "googleId", role`,
  );

  expect(rows).toEqual([
    { googleId: null, role: "USER" },
    { googleId: null, role: "USER" },
  ]);
});
