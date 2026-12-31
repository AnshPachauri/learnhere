import type { TestProject } from "vitest/node";
import { applyMigrations } from "../../scripts/apply-migrations.ts";
import { prepareTestDatabase } from "./test-database";

const recreate = "docker compose exec db dropdb -U learnhere learnhere_test";

export default async function requireDatabase({ config }: TestProject): Promise<void> {
  const url = config.env.DATABASE_URL ?? "postgresql://missing";
  await prepareTestDatabase(url);
  try {
    await applyMigrations(url);
  } catch (error) {
    throw new Error(`If a migration was rewritten, recreate the test database: ${recreate}`, {
      cause: error,
    });
  }
}
