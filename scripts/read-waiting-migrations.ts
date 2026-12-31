import { z } from "zod";
import { runPrisma } from "./run-prisma.ts";

const statusSchema = z.object({
  result: z.object({
    spaces: z.array(
      z.object({
        spaceId: z.string(),
        state: z.string(),
        migrations: z.array(z.object({ dirName: z.string(), status: z.string() })),
      }),
    ),
  }),
});
const migrationSchema = z.object({
  result: z.object({
    migration: z.object({
      preview: z.object({ statements: z.array(z.object({ body: z.string() })) }),
    }),
  }),
});

export type WaitingMigration = { name: string; sql: string };

async function readSql(url: string, name: string): Promise<string> {
  const shown = JSON.parse(await runPrisma(url, ["migration", "show", name, "--json"]));
  const { statements } = migrationSchema.parse(shown).result.migration.preview;
  return statements.map(({ body }) => `${body};`).join("\n");
}

export async function readWaitingMigrations(url: string): Promise<WaitingMigration[]> {
  const status = JSON.parse(await runPrisma(url, ["migration", "status", "--json"]));
  const app = statusSchema.parse(status).result.spaces.find(({ spaceId }) => spaceId === "app");
  if (app?.state === "up-to-date") return [];
  if (app?.state !== "pending") {
    throw new Error(`The migrations and the database do not fit together: ${app?.state}`);
  }
  const names = app.migrations
    .filter((migration) => migration.status === "pending")
    .map(({ dirName }) => dirName)
    .reverse();
  return Promise.all(names.map(async (name) => ({ name, sql: await readSql(url, name) })));
}
