import { readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndex } from "../../web/lib/timeline.mjs";
import { POSTER_SIZES } from "../posters/poster-assets.mjs";

// Next copies all of public/. Only publish live variants referenced by this catalog.
const root = fileURLToPath(new URL("../../web/out/posters/", import.meta.url));
const dramas = JSON.parse(await readFile(new URL("../../data/dramas.json", import.meta.url), "utf8"));
const dynasties = JSON.parse(await readFile(new URL("../../data/dynasties.json", import.meta.url), "utf8"));
const published = buildIndex(dynasties, dramas).flatMap(row => row.dramas);
const names = new Set(published.filter(d => d.poster_url).map(d => d.id + ".webp"));
const sizes = new Set(POSTER_SIZES.map(s => s.name));
for (const entry of await readdir(root, { withFileTypes: true })) {
  const dir = join(root, entry.name);
  if (!entry.isDirectory() || !sizes.has(entry.name)) {
    await rm(dir, { recursive: true, force: true });
    continue;
  }
  for (const file of await readdir(dir, { withFileTypes: true })) {
    if (!file.isFile() || !names.has(file.name)) {
      await rm(join(dir, file.name), { recursive: true, force: true });
    }
  }
}
