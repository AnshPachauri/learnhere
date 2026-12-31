import { afterAll, beforeAll, expect, test } from "vitest";
import { addAdminWithConfirmation } from "../../scripts/add-admin-with-confirmation";
import { applyMigrations } from "../../scripts/apply-migrations";
import { createFakeTerminal } from "../helpers/fake-terminal";
import { createDatabaseWithOwnLogin, createThrowawayDatabase } from "../helpers/throwaway-database";

let database: Awaited<ReturnType<typeof createDatabaseWithOwnLogin>>;

beforeAll(async () => {
  database = await createDatabaseWithOwnLogin();
  await applyMigrations(database.url);
}, 30_000);

afterAll(() => database?.drop());

async function savePerson(email: string, role: string): Promise<void> {
  await database.client.query("INSERT INTO users (email, name, role) VALUES ($1, 'Anna', $2)", [
    email,
    role,
  ]);
}

async function findRoles(email: string): Promise<string[]> {
  const { rows } = await database.client.query<{ role: string }>(
    "SELECT role FROM users WHERE email = $1",
    [email],
  );
  return rows.map(({ role }) => role);
}

test("shows the place, the cleaned email and the plan, then adds the admin", async () => {
  const email = "new.admin@gmail.com";
  let savedTooEarly = ["never asked"];
  const { terminal, shownBeforeQuestion, everythingShown } = createFakeTerminal(async () => {
    savedTooEarly = await findRoles(email);
    return "production";
  });
  const input = { email: "  New.Admin@Gmail.com ", name: "New Admin", promote: false };

  const message = await addAdminWithConfirmation(database.url, "production", input, terminal);

  expect(shownBeforeQuestion).toHaveLength(1);
  for (const part of ["localhost", database.name, email]) {
    expect(shownBeforeQuestion[0]).toContain(part);
  }
  expect(shownBeforeQuestion[0]).toMatch(/added as an admin/i);
  for (const secret of database.secrets) {
    expect(everythingShown() + message).not.toContain(secret);
  }
  expect(savedTooEarly).toEqual([]);
  expect(await findRoles(email)).toEqual(["ADMIN"]);
  expect(message).toContain(email);
});

test("says that a USER becomes an admin before promoting them", async () => {
  const email = "promoted@gmail.com";
  await savePerson(email, "USER");
  const { terminal, shownBeforeQuestion } = createFakeTerminal(() => "preview");
  const input = { email, name: "Anna", promote: true };

  await addAdminWithConfirmation(database.url, "preview", input, terminal);

  expect(shownBeforeQuestion).toHaveLength(1);
  expect(shownBeforeQuestion[0]).toMatch(/USER.*admin/s);
  expect(shownBeforeQuestion[0]).not.toMatch(/added as an admin/i);
  expect(await findRoles(email)).toEqual(["ADMIN"]);
});

test("someone who is already an admin is reported without asking", async () => {
  const email = "already@gmail.com";
  await savePerson(email, "ADMIN");
  const { terminal, shownBeforeQuestion } = createFakeTerminal(() => "production");
  const input = { email, name: "Anna", promote: false };

  const message = await addAdminWithConfirmation(database.url, "production", input, terminal);

  expect(message).toMatch(/already an admin/i);
  expect(shownBeforeQuestion).toEqual([]);
});

test("a USER without --promote is refused without asking", async () => {
  const email = "user@gmail.com";
  await savePerson(email, "USER");
  const { terminal, shownBeforeQuestion } = createFakeTerminal(() => "production");
  const input = { email, name: "Anna", promote: false };

  await expect(
    addAdminWithConfirmation(database.url, "production", input, terminal),
  ).rejects.toThrow("--promote");

  expect(shownBeforeQuestion).toEqual([]);
  expect(await findRoles(email)).toEqual(["USER"]);
});

test.each(["", "preview", "Production"])(
  "typing %j instead of production saves nothing",
  async (typed) => {
    const email = "refused@gmail.com";
    const { terminal, shownBeforeQuestion } = createFakeTerminal(() => typed);
    const input = { email, name: "Anna", promote: false };

    await expect(
      addAdminWithConfirmation(database.url, "production", input, terminal),
    ).rejects.toThrow();

    expect(shownBeforeQuestion).toHaveLength(1);
    expect(await findRoles(email)).toEqual([]);
  },
);

test("without a users table it says to run the migrations first, without asking", async () => {
  const empty = await createThrowawayDatabase();
  try {
    const { terminal, shownBeforeQuestion } = createFakeTerminal(() => "preview");
    const input = { email: "anna@gmail.com", name: "Anna", promote: false };

    await expect(addAdminWithConfirmation(empty.url, "preview", input, terminal)).rejects.toThrow(
      /migrat/i,
    );

    expect(shownBeforeQuestion).toEqual([]);
  } finally {
    await empty.drop();
  }
});
