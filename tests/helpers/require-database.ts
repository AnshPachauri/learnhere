import type { TestProject } from "vitest/node";
import { prepareTestDatabase } from "./test-database";

export default async function requireDatabase({ config }: TestProject): Promise<void> {
  await prepareTestDatabase(config.env.DATABASE_URL ?? "postgresql://missing");
}
