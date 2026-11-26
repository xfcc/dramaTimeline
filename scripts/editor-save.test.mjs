import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { writeDataFiles } from "../drama-edit/electron/data-files.cjs";

test("a failed preflight leaves the other catalog file intact", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "drama-editor-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "dynasties.json"), "[1]\n");
  await mkdir(join(dir, "dramas.json"));
  await assert.rejects(writeDataFiles(dir, "[]\n", "[]\n"));
  assert.equal(await readFile(join(dir, "dynasties.json"), "utf8"), "[1]\n");
});

test("a successful save replaces both files", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "drama-editor-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "dynasties.json"), "[1]\n");
  await writeFile(join(dir, "dramas.json"), "[2]\n");
  await writeDataFiles(dir, "[3]\n", "[4]\n");
  assert.equal(await readFile(join(dir, "dynasties.json"), "utf8"), "[3]\n");
  assert.equal(await readFile(join(dir, "dramas.json"), "utf8"), "[4]\n");
});
