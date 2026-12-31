import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const pinned = readFileSync(`${root}/.nvmrc`, "utf8").trim();

function validateWithNode(version) {
  const pretend = `Object.defineProperty(process, "versions", { value: { ...process.versions, node: "${version}" } });`;
  const args = ["--import", `data:text/javascript,${encodeURIComponent(pretend)}`, "scripts/validate-setup.mjs"];
  return spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
}

test("the setup check fails on another Node version and says which one to use", () => {
  const { status, stderr } = validateWithNode("25.8.2");
  assert.equal(status, 1);
  assert.match(stderr, new RegExp(`Node 25\\.8\\.2.*Node ${pinned}`));
});

test("the setup check accepts any release of the pinned Node version", () => {
  assert.doesNotMatch(validateWithNode(`${pinned}.99.0`).stderr, /Node/);
});
