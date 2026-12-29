import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { replaceBatch, snapshot, withPosterLock } from "../posters/atomic.mjs";

async function writeDataFiles(dir, dynasties, dramas, expected) {
  const files = await Promise.all(["dynasties.json", "dramas.json"].map(async (name, i) => {
    const target = join(dir, name);
    return { target, expected: expected?.[i] ?? await snapshot(target), content: i ? dramas : dynasties };
  }));
  return replaceBatch(files);
}

test("a failed preflight leaves the other catalog file intact", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "catalog-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "dynasties.json"), "[1]\n");
  await mkdir(join(dir, "dramas.json"));
  await assert.rejects(writeDataFiles(dir, "[]\n", "[]\n"));
  assert.equal(await readFile(join(dir, "dynasties.json"), "utf8"), "[1]\n");
});

test("a successful save replaces both files", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "catalog-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, "dynasties.json"), "[1]\n");
  await writeFile(join(dir, "dramas.json"), "[2]\n");
  await writeDataFiles(dir, "[3]\n", "[4]\n");
  assert.equal(await readFile(join(dir, "dynasties.json"), "utf8"), "[3]\n");
  assert.equal(await readFile(join(dir, "dramas.json"), "utf8"), "[4]\n");
});

test("a stale session cannot replace externally edited data", async t => {
  const dir = await mkdtemp(join(tmpdir(), "catalog-"));
  t.after(() => rm(dir, {recursive:true,force:true}));
  await writeFile(join(dir, "dynasties.json"), "original");
  await writeFile(join(dir, "dramas.json"), "external");
  await assert.rejects(writeDataFiles(dir, "new", "new", ["original","original"]), /外部修改/);
  assert.equal(await readFile(join(dir, "dynasties.json"), "utf8"), "original");
  assert.equal(await readFile(join(dir, "dramas.json"), "utf8"), "external");
});

test("second rename failure restores first file", async t => {
  const fs = (await import("node:fs/promises")).default;
  const dir = await mkdtemp(join(tmpdir(), "catalog-"));
  t.after(() => rm(dir, {recursive:true,force:true}));
  for (const name of ["dynasties.json","dramas.json"]) await writeFile(join(dir,name), "original");
  const rename = fs.rename;
  t.mock.method(fs,"rename", (from,to) => {
    if (to === join(dir,"dramas.json")) throw new Error("simulated");
    return rename(from,to);
  });
  await assert.rejects(writeDataFiles(dir,"new","new"), /simulated/);
  for (const name of ["dynasties.json","dramas.json"]) assert.equal(await readFile(join(dir,name),"utf8"),"original");
});

test("rechecks later targets and rolls back earlier installs on external edits", async t => {
  const fs = (await import("node:fs/promises")).default;
  const dir = await mkdtemp(join(tmpdir(), "catalog-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const first = join(dir, "dynasties.json"), second = join(dir, "dramas.json");
  await writeFile(first, "old");
  await writeFile(second, "old");
  const rename = fs.rename;
  t.mock.method(fs, "rename", async (from, to) => {
    await rename(from, to);
    if (to === first && !from.endsWith("backup")) await writeFile(second, "external");
  });
  await assert.rejects(writeDataFiles(dir, "new", "new"), /外部修改/);
  assert.equal(await readFile(first, "utf8"), "old");
  assert.equal(await readFile(second, "utf8"), "external");
});

test("poster tasks exclude each other and release the lock after failure", async t => {
  const dir = await mkdtemp(join(tmpdir(), "poster-lock-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(withPosterLock(dir, () => withPosterLock(dir, () => 1)), /海报任务正在运行/);
  assert.equal(await withPosterLock(dir, () => 2), 2);
});
