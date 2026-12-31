import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
const problems = [];

function frontmatter(path) {
  const match = read(path).match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return {};
  return Object.fromEntries(
    match[1].split("\n").filter((line) => line.includes(":")).map((line) => {
      const at = line.indexOf(":");
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
  );
}

function requireNamed(path, expected) {
  const { name, description } = frontmatter(path);
  if (name !== expected) problems.push(`${path}: name must be "${expected}"`);
  if (!description) problems.push(`${path}: description is missing`);
}

const pinnedNode = read(".nvmrc").trim();
if (process.versions.node.split(".")[0] !== pinnedNode) {
  problems.push(`Node ${process.versions.node} is running, but this project needs Node ${pinnedNode}. Run "fnm use" or "nvm use".`);
}

const agentsMd = read("AGENTS.md");
if (agentsMd.split("\n").length > 60) problems.push("AGENTS.md: longer than 60 lines. Move a rule into a check or a doc.");
if (read("CLAUDE.md").trim() !== "@AGENTS.md") problems.push("CLAUDE.md: must only load AGENTS.md");

for (const file of readdirSync(join(root, ".claude/agents"))) requireNamed(`.claude/agents/${file}`, file.replace(/\.md$/, ""));
for (const folder of readdirSync(join(root, ".claude/skills"))) requireNamed(`.claude/skills/${folder}/SKILL.md`, folder);

const settings = JSON.parse(read(".claude/settings.json"));
for (const group of Object.values(settings.hooks ?? {}).flat()) {
  for (const hook of group.hooks) {
    const script = hook.args?.[0]?.replace("${CLAUDE_PROJECT_DIR}/", "");
    if (!script || !existsSync(join(root, script))) problems.push(`.claude/settings.json: hook script not found: ${script}`);
  }
}

const scripts = JSON.parse(read("package.json")).scripts;
for (const { script } of JSON.parse(read("scripts/checks.json"))) {
  if (!scripts[script]) problems.push(`scripts/checks.json: package.json has no script "${script}"`);
}

const guides = ["AGENTS.md", "README.md", "docs/build-plan.md", "docs/TICKETS.md", "docs/hld/README.md", ...readdirSync(join(root, ".claude/skills")).map((name) => `.claude/skills/${name}/SKILL.md`)];
for (const guide of guides) {
  for (const [, path] of read(guide).matchAll(/`((?:docs|scripts|\.claude)\/[\w./-]*)`/g)) {
    if (!existsSync(join(root, path))) problems.push(`${guide}: points to ${path}, which does not exist`);
  }
}

const localNotes = "CLAUDE.local.md";
if (existsSync(join(root, localNotes))) {
  for (const [, path] of read(localNotes).matchAll(/^@(\S+)$/gm)) {
    if (!existsSync(join(root, path))) problems.push(`${localNotes}: loads ${path}, which does not exist`);
  }
}

const tickets = read("docs/TICKETS.md");
const ids = [...tickets.matchAll(/^- \*\*(HUB-\d+[A-Z]?)\b/gm)].map((match) => match[1]);
if (ids.length === 0) problems.push("docs/TICKETS.md: no tickets found");
for (const id of ids.filter((id, index) => ids.indexOf(id) !== index)) problems.push(`docs/TICKETS.md: ${id} appears twice`);
for (const [, list] of tickets.matchAll(/Depends on: (.+)/g)) {
  for (const id of list.match(/HUB-\d+[A-Z]?/g) ?? []) {
    if (!ids.includes(id)) problems.push(`docs/TICKETS.md: depends on ${id}, which does not exist`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
