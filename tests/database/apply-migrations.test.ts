import type { Client } from "pg";
import { afterEach, beforeEach, expect, test } from "vitest";
import { applyMigrations } from "../../scripts/apply-migrations";
import { createThrowawayDatabase, waitUntilWaiting } from "../helpers/throwaway-database";

const cliTimeoutMs = 40_000;
const prismaLock = "hashtext('prisma_8.contract.marker')";
const appliedToApp = "SELECT migration_name FROM prisma.ledger WHERE space = 'app'";
const usersTable = "SELECT to_regclass('public.users')::text AS name";

let database: Awaited<ReturnType<typeof createThrowawayDatabase>>;

beforeEach(async () => {
  database = await createThrowawayDatabase();
}, 30_000);

afterEach(() => database?.drop());

async function readRows(client: Client, query: string) {
  return (await client.query(query)).rows;
}

test(
  "a second run changes nothing",
  async () => {
    const { client, url } = database;
    const readEverything = async () => ({
      ledger: await readRows(client, "SELECT * FROM prisma.ledger ORDER BY id"),
      signatures: await readRows(client, "SELECT * FROM prisma.signatures ORDER BY space"),
      users: await readRows(client, "SELECT * FROM users"),
    });
    await applyMigrations(url);
    await client.query("INSERT INTO users (email, name) VALUES ('anna@gmail.com', 'Anna')");
    const before = await readEverything();

    await applyMigrations(url);

    expect(await readEverything()).toEqual(before);
    expect(before.users).toHaveLength(1);
  },
  cliTimeoutMs,
);

test(
  "a migration that fails at its last statement leaves nothing behind and can run again",
  async () => {
    const { client, url } = database;
    await client.query(`
      CREATE SEQUENCE "users_googleId_key";
      CREATE SEQUENCE users_created;
      CREATE FUNCTION count_users_created() RETURNS event_trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_event_trigger_ddl_commands()
          WHERE command_tag = 'CREATE TABLE' AND object_identity = 'public.users'
        ) THEN PERFORM nextval('public.users_created'); END IF;
      END $$;
      CREATE EVENT TRIGGER watch_users ON ddl_command_end EXECUTE FUNCTION count_users_created();
    `);

    await expect(applyMigrations(url)).rejects.toThrow("users_googleId_key");

    expect(await readRows(client, "SELECT is_called FROM users_created")).toEqual([
      { is_called: true },
    ]);
    expect(await readRows(client, usersTable)).toEqual([{ name: null }]);

    await client.query('DROP SEQUENCE "users_googleId_key"');
    await applyMigrations(url);

    expect(await readRows(client, usersTable)).toEqual([{ name: "users" }]);
    expect(await readRows(client, appliedToApp)).toHaveLength(1);
  },
  cliTimeoutMs,
);

test(
  "two runs at the same moment both succeed and apply the migration once",
  async () => {
    const { client, url } = database;
    await client.query(`SELECT pg_advisory_lock(${prismaLock})`);
    const runs = Promise.allSettled([applyMigrations(url), applyMigrations(url)]);
    try {
      await waitUntilWaiting(client, 2);
    } finally {
      await client.query(`SELECT pg_advisory_unlock(${prismaLock})`);
      await runs;
    }

    expect((await runs).map(({ status }) => status)).toEqual(["fulfilled", "fulfilled"]);
    expect(await readRows(client, appliedToApp)).toEqual([
      { migration_name: expect.stringMatching(/add_users$/) },
    ]);
  },
  cliTimeoutMs,
);
