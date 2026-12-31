import { execFile } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { promisify } from "node:util";
import type { Client } from "pg";
import { afterAll, beforeAll, expect, test } from "vitest";
import { applyMigrations } from "../../scripts/apply-migrations";
import { migrateWithConfirmation } from "../../scripts/migrate-with-confirmation";
import { readWaitingMigrations } from "../../scripts/read-waiting-migrations";
import { createFakeTerminal } from "../helpers/fake-terminal";
import { addNicknameToContract, copyProject } from "../helpers/project-copy";
import { createDatabaseWithOwnLogin } from "../helpers/throwaway-database";

type Database = Awaited<ReturnType<typeof createDatabaseWithOwnLogin>>;
type Operation = { execute: { sql: string }[] };

const cliTimeoutMs = 40_000;
const firstMigration = readdirSync("migrations/app").sort()[0] ?? "missing";
const operations: Operation[] = JSON.parse(
  readFileSync(`migrations/app/${firstMigration}/ops.json`, "utf8"),
);
const statements = operations.flatMap(({ execute }) => execute.map(({ sql }) => sql));

let empty: Database;
let migrated: Database;

beforeAll(async () => {
  empty = await createDatabaseWithOwnLogin();
  migrated = await createDatabaseWithOwnLogin();
  await applyMigrations(migrated.url);
}, 30_000);

afterAll(() => Promise.all([empty?.drop(), migrated?.drop()]));

async function readSchemas(client: Client) {
  return (await client.query("SELECT nspname FROM pg_namespace ORDER BY nspname")).rows;
}

async function hasUsersTable(client: Client): Promise<boolean> {
  const { rows } = await client.query("SELECT to_regclass('public.users') IS NOT NULL AS found");
  return rows[0].found;
}

async function run(project: string, command: string, input: string[], url: string) {
  const env = { ...process.env, DATABASE_URL: url, DO_NOT_TRACK: "1" };
  return (await promisify(execFile)(command, input, { cwd: project, env })).stdout;
}

test.concurrent(
  "a waiting migration is listed with all its SQL, and looking changes nothing",
  async () => {
    const before = await readSchemas(empty.client);

    const waiting = await readWaitingMigrations(empty.url);

    expect(waiting.map(({ name }) => name)).toEqual([firstMigration]);
    for (const statement of statements) expect(waiting[0]?.sql).toContain(statement);
    expect(await readSchemas(empty.client)).toEqual(before);
  },
  cliTimeoutMs,
);

test.concurrent(
  "only migrations that are not applied yet are listed, oldest first",
  async () => {
    const project = copyProject();
    const prisma = (...input: string[]) =>
      run(project, "npx", ["--no-install", "prisma", ...input, "--no-interactive"], empty.url);
    const readNames = async (url: string) => {
      const code = `
        import { readWaitingMigrations } from "./scripts/read-waiting-migrations.ts";
        const waiting = await readWaitingMigrations(process.env.DATABASE_URL);
        console.log(JSON.stringify(waiting.map(({ name }) => name)));
      `;
      const input = ["--input-type=module", "-e", code];
      return JSON.parse(await run(project, process.execPath, input, url));
    };
    try {
      addNicknameToContract(project);
      await prisma("contract", "emit");
      await prisma("migration", "plan", "--from", firstMigration, "--name", "add_nickname");
      const second = expect.stringMatching(/_add_nickname$/);

      expect(await readNames(migrated.url)).toEqual([second]);
      expect(await readNames(empty.url)).toEqual([firstMigration, second]);
    } finally {
      rmSync(project, { recursive: true, force: true });
    }
  },
  cliTimeoutMs,
);

test.concurrent(
  "an unreachable database is an error that does not show the login",
  async () => {
    const url = "postgresql://marker-user:marker-secret@localhost:1/learnhere_test";

    const refusal = await readWaitingMigrations(url).then(() => "no error", String);

    expect(refusal).toMatch(/^Error: Database connection failed/);
    expect(refusal).not.toMatch(/marker-user|marker-secret/);
  },
  cliTimeoutMs,
);

test.concurrent(
  "says so when nothing is waiting, without asking",
  async () => {
    const { terminal, shownBeforeQuestion } = createFakeTerminal(() => "production");

    const message = await migrateWithConfirmation(migrated.url, "production", terminal);

    expect(message).toMatch(/nothing/i);
    expect(shownBeforeQuestion).toEqual([]);
  },
  cliTimeoutMs,
);

test.concurrent.each(["", "preview", "Production", "production "])(
  "typing %j instead of production applies nothing",
  async (typed) => {
    const { terminal, shownBeforeQuestion } = createFakeTerminal(() => typed);

    await expect(migrateWithConfirmation(empty.url, "production", terminal)).rejects.toThrow();

    expect(shownBeforeQuestion).toHaveLength(1);
    expect(await hasUsersTable(empty.client)).toBe(false);
  },
  cliTimeoutMs,
);

test.concurrent(
  "everything is shown before the question, never the login, and the typed name applies it",
  async () => {
    const database = await createDatabaseWithOwnLogin();
    try {
      const { client, name, secrets, url } = database;
      let appliedTooEarly = true;
      const { terminal, shownBeforeQuestion, everythingShown } = createFakeTerminal(async () => {
        appliedTooEarly = await hasUsersTable(client);
        return "preview";
      });

      const message = await migrateWithConfirmation(url, "preview", terminal);

      expect(shownBeforeQuestion).toHaveLength(1);
      for (const part of ["localhost", name, firstMigration, ...statements]) {
        expect(shownBeforeQuestion[0]).toContain(part);
      }
      for (const secret of secrets) expect(everythingShown() + message).not.toContain(secret);
      expect(appliedTooEarly).toBe(false);
      expect(await hasUsersTable(client)).toBe(true);
    } finally {
      await database.drop();
    }
  },
  cliTimeoutMs,
);

test.concurrent(
  "stops when the waiting migrations changed while the name was typed",
  async () => {
    const database = await createDatabaseWithOwnLogin();
    try {
      const { terminal, shownBeforeQuestion } = createFakeTerminal(async () => {
        await applyMigrations(database.url);
        return "preview";
      });

      await expect(migrateWithConfirmation(database.url, "preview", terminal)).rejects.toThrow(
        /changed/i,
      );

      expect(shownBeforeQuestion).toHaveLength(1);
    } finally {
      await database.drop();
    }
  },
  cliTimeoutMs,
);
