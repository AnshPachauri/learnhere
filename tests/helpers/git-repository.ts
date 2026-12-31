import { execFileSync } from "node:child_process";

const settings = [
  "user.name=Test",
  "user.email=test@example.com",
  "commit.gpgsign=false",
  "core.hooksPath=/dev/null",
].flatMap((setting) => ["-c", setting]);

export function git(folder: string, ...input: string[]): void {
  execFileSync("git", [...settings, ...input], { cwd: folder, stdio: "pipe" });
}

export function commitEverything(folder: string): void {
  git(folder, "init", "--quiet");
  git(folder, "add", ".");
  git(folder, "commit", "--quiet", "-m", "start");
}
