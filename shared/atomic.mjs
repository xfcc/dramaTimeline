import fs from "node:fs/promises";
import path from "node:path";

// All cooperating poster commands use the same directory lock, including previews.
export async function withPosterLock(dataDir, action) {
  const lock = path.join(dataDir, ".poster-lock");
  try {
    await fs.mkdir(lock);
  } catch (error) {
    if (error.code === "EEXIST") throw new Error("海报任务正在运行或上次异常中断，请检查 " + lock);
    throw error;
  }
  try {
    return await action();
  } finally {
    await fs.rmdir(lock);
  }
}

export async function snapshot(target) {
  try {
    if (!(await fs.lstat(target)).isFile()) throw new Error(target + " 不是普通文件");
    return await fs.readFile(target);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function check(target, expected) {
  const current = await snapshot(target);
  if (current === null ? expected !== null : expected === null || !current.equals(Buffer.from(expected))) {
    throw new Error(target + " 已在外部修改，请重新加载");
  }
}

// Recheck each target immediately before installing it. A crash can still require manual recovery.
export async function replaceBatch(files) {
  const staged = [];
  const installed = [];
  let keep = false;
  try {
    for (const { target, content, expected } of files) {
      if (expected === undefined) throw new Error("缺少文件快照 " + target);
      const dir = await fs.mkdtemp(path.join(path.dirname(target), ".poster-stage-"));
      const item = { dir, target, expected, content, next: path.join(dir, "next"), backup: path.join(dir, "backup") };
      staged.push(item);
      await check(target, expected);
      if (expected !== null) await fs.copyFile(target, item.backup);
      await fs.writeFile(item.next, content);
    }
    for (const item of staged) {
      await check(item.target, item.expected);
      if (item.expected === null) await fs.link(item.next, item.target);
      else await fs.rename(item.next, item.target);
      installed.push(item);
    }
  } catch (error) {
    for (const item of installed.reverse()) {
      try {
        await check(item.target, item.content);
        if (item.expected === null) await fs.unlink(item.target);
        else await fs.rename(item.backup, item.target);
      } catch {
        keep = true;
      }
    }
    if (keep) throw new Error("恢复失败，保留备份：" + staged.map(s => s.dir).join(", "), { cause: error });
    throw error;
  } finally {
    if (!keep) await Promise.all(staged.map(s => fs.rm(s.dir, { recursive: true, force: true })));
  }
}
