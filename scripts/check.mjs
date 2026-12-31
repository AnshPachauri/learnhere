import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const checks = JSON.parse(readFileSync(new URL("./checks.json", import.meta.url), "utf8"));
let failed = 0;

for (const { name, script } of checks) {
  const result = spawnSync(`npm run --silent ${script}`, { shell: true, encoding: "utf8" });
  if (result.status === 0) {
    console.log(`ok    ${name}`);
    continue;
  }
  failed += 1;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split("\n").slice(-40).join("\n");
  console.log(`FAIL  ${name}  (npm run ${script})\n${output}\n`);
}

console.log(failed ? `\n${failed} of ${checks.length} checks failed` : `\nAll ${checks.length} checks passed`);
process.exitCode = failed ? 1 : 0;
