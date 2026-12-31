import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

const PATTERNS = [
  ["Claude API key", /sk-ant-[\w-]{20,}/],
  ["GitHub token", /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,})/],
  ["AWS key", /\bAKIA[0-9A-Z]{16}\b/],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["database password", /postgres(?:ql)?:\/\/[^\s:"'<]+:(?!password@|<)[^\s@"']+@(?!localhost|127\.0\.0\.1)/],
];

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\0")
  .filter((file) => file && existsSync(file));

const problems = [];
for (const file of files) {
  if (/^\.env(\.|$)/.test(basename(file)) && basename(file) !== ".env.example") {
    problems.push(`${file}: environment files must not be committed`);
    continue;
  }
  const text = readFileSync(file, "utf8");
  for (const [name, pattern] of PATTERNS) {
    if (pattern.test(text)) problems.push(`${file}: looks like it contains a ${name}`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
