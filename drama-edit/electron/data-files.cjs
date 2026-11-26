const fs = require("node:fs/promises");
const path = require("node:path");

async function writeDataFiles(dir, dynastiesJson, dramasJson) {
  const files = [
    ["dynasties.json", dynastiesJson],
    ["dramas.json", dramasJson],
  ];
  const stagingDir = await fs.mkdtemp(path.join(dir, ".drama-edit-"));
  try {
    for (const [name, json] of files) {
      const target = path.join(dir, name);
      const stat = await fs.lstat(target);
      if (!stat.isFile()) throw new Error(`${name} 不是普通文件`);
      await fs.writeFile(path.join(stagingDir, name), json, { encoding: "utf8", mode: stat.mode & 0o777 });
    }
    for (const [name] of files) {
      await fs.rename(path.join(stagingDir, name), path.join(dir, name));
    }
  } finally {
    await fs.rm(stagingDir, { recursive: true, force: true });
  }
  return { ok: true };
}

module.exports = { writeDataFiles };
