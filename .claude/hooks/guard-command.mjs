import { pathToFileURL } from "node:url";

const RULES = [
  [/\bgit\s+(-[cC]\s+\S+\s+)*(commit|push)\b/i, "Ansh commits and pushes himself. Suggest a commit message instead."],
  [/\bgh\s+pr\s+(create|merge|ready)\b/i, "Ansh opens and merges PRs. Give him the PR text instead."],
  [/\bgit\s+restore\b(?![^\n;&|]*--staged)|\bgit\s+checkout\s+([^\n;&|]*\s)?(--\s|\.(\s|$))|\bgit\s+stash\s+(drop|clear)\b/i, "This throws away uncommitted work. Ask Ansh first."],
  [/\bgit\s+reset\s+[^\n;&|]*--hard\b/i, "A hard reset deletes uncommitted work. Ask Ansh first."],
  [/\bgit\s+clean\s+[^\n;&|]*-[a-z]*f/i, "git clean deletes untracked files. Ask Ansh first."],
  [/\bgh\s+repo\s+(delete|edit)\b/i, "Repository settings belong to Ansh."],
  [/\bgh\s+api\b(?![^\n;&|]*\s(-X\s*|--method[=\s]\s*)["']?GET\b)[^\n;&|]*\s(-X|--method|-f|--field|--raw-field|--input)/i, "This can change things on GitHub. Ansh does that himself. To read, use -X GET."],
  [/\bprisma(@\S+)?\s([^\n;&|]*\s)?(migrate|db\s+(init|migrate|push|sign))\b/i, "This could change any database. For the local one, use npm run db:migrate. Neon belongs to Ansh."],
  [/\bdb:(migrate|add-admin):neon\b|\bnode\s[^\n;&|]*db-(migrate|add-admin)-neon\b/i, "Only Ansh runs commands on Neon, in his own terminal."],
  [/\bprisma(@\S+)?\s([^\n;&|]*\s)?deploy\b/i, "Ansh deploys."],
  [/\bprisma(@\S+)?\s([^\n;&|]*\s)?db\s+update\b(?![^\n;&|]*\s--dry-run\b)/i, "This changes the database without a migration and can delete data. Write a migration instead."],
  [/\b(docker(-compose|\s+compose)\b[^\n;&|]*\s(down|rm)|npm\s+run\s+db:down)\b[^\n;&|]*\s(-[a-z]*v[a-z]*|--volumes)\b/i, "This deletes the local database. Ask Ansh first."],
  [/\bdocker\s+(volume\s+(rm|remove|prune)|system\s+prune)\b/i, "This deletes Docker data, maybe from other projects. Ask Ansh first."],
  [/\b(vercel|vc)(@\S+)?\s([^\n;&|]*\s)?(--prod\b|--target[=\s]\s*["']?production\b|(promote|rollback|redeploy)\b)/i, "Ansh deploys to production."],
  [/\b(vercel|vc)(@\S+)?\s([^\n;&|]*\s)?(env|pull)\b/i, "This reads or changes secrets on Vercel. Ansh does that himself."],
  [/(?<!\w)\.env\b(?!\.example\b(?!\.\w))/i, "Secrets in .env files stay unread. Use .env.example for variable names."],
  [/\bgit\b[^\n;&|]*\s--(no-index|output)(=|\s|$)/i, "This makes git read or write any file. Use a plain git diff."],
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
