import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const committedFolder = "src/server/prisma";
const generatedFiles = ["contract.json", "contract.d.ts"];
const freshFolder = mkdtempSync(join(tmpdir(), "learnhere-contract-"));

const read = (path) => (existsSync(path) ? readFileSync(path, "utf8").replaceAll("\r\n", "\n") : null);

try {
  const emit = spawnSync("npx", ["--no-install", "prisma", "contract", "emit", "--no-interactive", "--output-path", freshFolder], {
    encoding: "utf8",
    env: { ...process.env, DO_NOT_TRACK: "1" },
  });
  if (emit.status !== 0) {
    console.error(`Prisma could not read the contract.\n${emit.error?.message ?? ""}${emit.stdout ?? ""}${emit.stderr ?? ""}`);
    process.exitCode = 1;
  } else {
    const outdated = generatedFiles.filter((file) => {
      const fresh = read(join(freshFolder, file));
      return fresh === null || fresh !== read(join(committedFolder, file));
    });
    if (outdated.length) {
      console.error(`Out of date in ${committedFolder}: ${outdated.join(", ")}. Run npm run contract:emit and commit the result.`);
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(freshFolder, { recursive: true, force: true });
}
