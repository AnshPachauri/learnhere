import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";
import { runCommand } from "./run-command.ts";

const contractSchema = z.object({ storage: z.object({ storageHash: z.string() }) });
const listSchema = z.object({
  result: z.object({
    spaces: z.array(
      z.object({
        spaceId: z.string(),
        migrations: z.array(
          z.object({ dirName: z.string(), from: z.string().nullish(), to: z.string() }),
        ),
      }),
    ),
  }),
});

function runPrisma(...input: string[]): string {
  const { status, stdout, stderr } = spawnSync(
    "npx",
    ["--no-install", "prisma", "migration", ...input, "--no-interactive"],
    { encoding: "utf8", env: { ...process.env, DO_NOT_TRACK: "1" } },
  );
  if (status !== 0) throw new Error(`The migration files are damaged.\n${stdout}${stderr}`);
  return stdout;
}

function findNewest() {
  const { spaces } = listSchema.parse(JSON.parse(runPrisma("list", "--json"))).result;
  const migrations = spaces.find(({ spaceId }) => spaceId === "app")?.migrations ?? [];
  const starts = migrations.map(({ from }) => from);
  return migrations.filter(({ to }) => !starts.includes(to));
}

await runCommand(async () => {
  if (!existsSync("migrations/app")) throw new Error("There is no migration in migrations/app.");
  runPrisma("check");

  const [newest, ...others] = findNewest();
  if (!newest) throw new Error("There is no newest migration in migrations/app.");
  if (others.length) {
    const names = [newest, ...others].map(({ dirName }) => dirName).join(", ");
    throw new Error(`These migrations are all the newest: ${names}. Only one may be.`);
  }

  const contract = JSON.parse(readFileSync("src/server/prisma/contract.json", "utf8"));
  if (contractSchema.parse(contract).storage.storageHash !== newest.to) {
    throw new Error(
      `The contract changed after ${newest.dirName}. Write a migration: npx prisma migration plan --from ${newest.dirName} --name <what_changed>`,
    );
  }
  return `The contract matches ${newest.dirName}.`;
});
