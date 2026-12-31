import { inspect } from "node:util";
import { expect, test } from "vitest";
import { applyMigrations } from "../../scripts/apply-migrations";
import { createDatabaseWithOwnLogin } from "../helpers/throwaway-database";

test("a failed migration shows the reason without the user, password or address", async () => {
  const database = await createDatabaseWithOwnLogin();
  try {
    const { client, secrets, url } = database;
    const reason = `Storage is full. Login ${secrets.join(" ")}. Address ${url}. Ask for more space.`;
    await client.query(`
      CREATE FUNCTION fail_with_secrets() RETURNS event_trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION USING MESSAGE = ${client.escapeLiteral(reason)};
      END $$;
      CREATE EVENT TRIGGER fail_with_secrets ON ddl_command_end EXECUTE FUNCTION fail_with_secrets();
    `);

    const refusal: unknown = await applyMigrations(url).then(
      () => "not refused",
      (error: unknown) => error,
    );

    expect(String(refusal)).toContain("Storage is full.");
    expect(String(refusal)).toContain("Ask for more space.");
    for (const secret of [...secrets, url]) expect(inspect(refusal)).not.toContain(secret);
  } finally {
    await database.drop();
  }
}, 40_000);
