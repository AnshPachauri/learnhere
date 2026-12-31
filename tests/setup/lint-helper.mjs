import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";

const eslint = new ESLint({ cwd: fileURLToPath(new URL("../..", import.meta.url)) });

export async function findProblems(rule, filePath, code) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages
    .filter(({ ruleId, fatal }) => fatal || ruleId === rule)
    .map(({ message }) => message);
}
