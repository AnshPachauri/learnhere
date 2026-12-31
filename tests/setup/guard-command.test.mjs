import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { findProblem } from "../../.claude/hooks/guard-command.mjs";

const blocked = [
  "git commit -m x",
  "git add . && git commit -m x",
  "git -C ../learnhere commit -m x",
  "git push",
  "git push -u origin feat/x",
  "git push --force",
  "gh pr create --draft",
  "git restore src/app",
  "git checkout -- src/app/page.tsx",
  "git checkout .",
  "git stash clear",
  "git reset --hard HEAD~1",
  "git clean -fd",
  "gh pr merge 3",
  "npx prisma migrate reset",
  "npx prisma db push --accept-data-loss",
  "npx prisma migrate deploy",
  "npx prisma db update",
  "npx prisma --yes db update",
  "npx prisma db update --delete User",
  "npx prisma db update --dry-run && npx prisma db update",
  "docker compose down -v",
  "docker compose down --volumes",
  "docker compose -p learnhere down --remove-orphans -v",
  "docker-compose down -v",
  "docker compose rm -sfv db",
  "npm run db:down -- -v",
  "docker volume rm learnhere_db-data",
  "docker volume prune -f",
  "docker system prune",
  "vercel deploy --prod",
  "cat .env",
  "cat ./.env.local",
  "Get-Content .env",
  "git diff --no-index /dev/null .env.local",
  "git diff --no-index -- docs /tmp/copy",
  "git diff --output=AGENTS.md",
  "git log -p --output AGENTS.md",
  "git show HEAD:.env",
  "sed -n 1p .env.production",
  "cat .env*",
  "cat <.env",
  "node --env-file=.env.local app.mjs",
  "cat .env.example .env.local",
  "npx prisma migrate dev --name notes",
  "npx prisma db migrate --db postgresql://localhost/x",
  "npx prisma db migrate --dry-run",
  "npx prisma --yes db migrate",
  "npx prisma@8.0.1 db init",
  "npx prisma db push",
  "npx prisma db sign",
  "npx prisma deploy",
  "npm run db:migrate:neon -- preview",
  "npm run --silent db:migrate:neon -- preview",
  'npm run db:add-admin:neon -- production a@gmail.com "A"',
  "node scripts/db-migrate-neon.ts production",
  "node scripts/db-add-admin-neon.ts preview x",
  "vercel deploy --target production",
  "vercel --target=production",
  "vercel promote x",
  "vercel rollback",
  "vercel redeploy x",
  "npx vercel@latest env pull",
  "vercel pull",
  "gh api -X PUT repos/a/b/pulls/1/merge",
  "gh api repos/a/b/pulls/1/merge --method=PUT",
  "gh api graphql -f query=x",
  "rm -rf .git",
  "rm -rf .",
  "Remove-Item -Recurse -Force .git",
];

const allowed = [
  "git status --short",
  "git diff origin/main",
  "git log --oneline -5",
  "git switch -c feat/hub-02-notes",
  "git checkout -b feat/x",
  "git restore --staged src/app",
  "npm run check",
  "npx prisma db update --dry-run",
  "npx prisma db verify",
  "npx prisma migration plan",
  "npm run build:vercel",
  "cat vercel.json",
  "vercel logs x",
  "gh api repos/a/b/pulls/1",
  "gh api -X GET search/issues -f q=x",
  "git diff --stat -- .env.example",
  "grep -rn process.env src",
  "npx prisma contract emit",
  "npm run db:up",
  "npm run db:down",
  "npm run db:migrate",
  'npm run db:add-admin -- a@gmail.com "A"',
  "cat scripts/db-migrate-neon.ts",
  "docker compose up -d --wait",
  "docker compose down",
  "docker compose down && node -v",
  "docker volume ls",
  "cat .env.example",
  "cat src/env.ts",
  "rm -rf .next",
  "rm -rf node_modules",
  "gh pr view 3",
];

for (const command of blocked) test(`blocks: ${command}`, () => assert.ok(findProblem(command)));
for (const command of allowed) test(`allows: ${command}`, () => assert.equal(findProblem(command), null));

test("the reason for blocking a raw migrate command names the safe one", () => {
  assert.match(findProblem("npx prisma db migrate"), /npm run db:migrate/);
});

const hook = fileURLToPath(new URL("../../.claude/hooks/guard-command.mjs", import.meta.url));
const runHook = (input) => spawnSync(process.execPath, [hook], { input, encoding: "utf8" });

test("no pre-approved git diff takes free arguments", () => {
  const settings = JSON.parse(readFileSync(new URL("../../.claude/settings.json", import.meta.url), "utf8"));
  const open = settings.permissions.allow.filter((rule) => /^Bash\(git diff\b.*\*/.test(rule));
  assert.deepEqual(open, []);
});

test("the hook exits with 2 and gives a reason when it blocks", () => {
  const result = runHook(JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 3" } }));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /merges/);
});
test("the hook exits with 0 for a normal command", () => {
  assert.equal(runHook(JSON.stringify({ tool_name: "Bash", tool_input: { command: "npm run check" } })).status, 0);
});
test("the hook blocks when it cannot read its input", () => assert.equal(runHook("not json").status, 2));
