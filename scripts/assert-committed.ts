import { spawnSync } from "node:child_process";

const folders = ["migrations", "src/server/prisma"];

export function assertMigrationsCommitted(folder: string): void {
  const { status, stdout } = spawnSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all", "--", ...folders],
    { cwd: folder, encoding: "utf8" },
  );
  if (status !== 0) throw new Error("Git could not say whether the migrations are committed.");
  if (stdout === "") return;
  throw new Error(`Commit these files first, so only reviewed SQL can run:\n${stdout.trimEnd()}`);
}
