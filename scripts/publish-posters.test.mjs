import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("poster publish leaves unrelated staged changes out of the commit", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "drama-publish-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("init", "-q");
  git("config", "user.name", "Poster test");
  git("config", "user.email", "posters@example.test");
  git("config", "commit.gpgsign", "false");
  git("commit", "--allow-empty", "-qm", "Initial");
  mkdirSync(join(cwd, "data"));
  mkdirSync(join(cwd, "public/posters"), { recursive: true });
  writeFileSync(join(cwd, "data/dramas.json"), "[]\n");
  writeFileSync(join(cwd, "README.md"), "unrelated\n");
  git("add", "README.md");
  execFileSync(process.execPath, [fileURLToPath(new URL("./publish-posters.mjs", import.meta.url))], { cwd });
  assert.equal(git("diff-tree", "--no-commit-id", "--name-only", "-r", "HEAD"), "data/dramas.json");
  assert.equal(git("diff", "--cached", "--name-only"), "README.md");
});
