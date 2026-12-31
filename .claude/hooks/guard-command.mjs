import { pathToFileURL } from "node:url";

const RULES = [
  [/\bgit\s+(-[cC]\s+\S+\s+)*(commit|push)\b/i, "Ansh commits and pushes himself. Suggest a commit message instead."],
  [/\bgh\s+pr\s+(create|merge|ready)\b/i, "Ansh opens and merges PRs. Give him the PR text instead."],
  [/\bgit\s+restore\b(?![^\n;&|]*--staged)|\bgit\s+checkout\s+([^\n;&|]*\s)?(--\s|\.(\s|$))|\bgit\s+stash\s+(drop|clear)\b/i, "This throws away uncommitted work. Ask Ansh first."],
  [/\bgit\s+reset\s+[^\n;&|]*--hard\b/i, "A hard reset deletes uncommitted work. Ask Ansh first."],
  [/\bgit\s+clean\s+[^\n;&|]*-[a-z]*f/i, "git clean deletes untracked files. Ask Ansh first."],
  [/\bgh\s+repo\s+(delete|edit)\b/i, "Repository settings belong to Ansh."],
  [/\bprisma\s+migrate\s+reset\b/i, "This deletes the database. Ask Ansh first."],
  [/\bprisma\s+db\s+push\b[^\n;&|]*--(accept-data-loss|force-reset)\b/i, "This can delete data. Write a migration instead."],
  [/\bprisma\s+migrate\s+deploy\b/i, "Ansh runs production migrations."],
  [/\bprisma\s+db\s+update\b(?![^\n;&|]*\s--dry-run\b)/i, "This changes the database without a migration and can delete data. Write a migration instead."],
  [/\b(docker(-compose|\s+compose)\b[^\n;&|]*\s(down|rm)|npm\s+run\s+db:down)\b[^\n;&|]*\s(-[a-z]*v[a-z]*|--volumes)\b/i, "This deletes the local database. Ask Ansh first."],
  [/\bdocker\s+(volume\s+(rm|remove|prune)|system\s+prune)\b/i, "This deletes Docker data, maybe from other projects. Ask Ansh first."],
  [/\bvercel\b[^\n;&|]*\s--prod\b/i, "Ansh deploys to production."],
  [/\b(cat|type|more|less|head|tail|grep|findstr|Get-Content|gc|cp|copy)\b[^\n;&|]*(^|[\s"'/\\])\.env(?!\.example\b)(\.[\w.-]+)?(?=["'\s;&|]|$)/i, "Secrets in .env files stay unread. Use .env.example for variable names."],
  [/\brm\s+(-[a-z]+\s+)*["']?(\/|~|\.|\.\.|\*|\.git)\/?["']?(\s|$)/i, "This deletes far too much. Name the exact file or folder."],
  [/\bRemove-Item\b[^\n;&|]*\s["']?(\.git|\.|~|\*|[a-z]:\\)["']?(\s|$)/i, "This deletes far too much. Name the exact file or folder."],
];

export function findProblem(command) {
  for (const [pattern, reason] of RULES) {
    if (pattern.test(command)) return reason;
  }
  return null;
}

async function main() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.stderr.write("Command guard could not read its input, so the command was stopped.");
    process.exitCode = 2;
    return;
  }
  const command = input?.tool_input?.command ?? "";
  const reason = findProblem(command);
  if (reason) {
    process.stderr.write(reason);
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
