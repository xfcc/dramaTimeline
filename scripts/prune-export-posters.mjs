import { rm } from "node:fs/promises";

// Next copies public/ into out/. Keep archival sizes in public/ for content bundles.
for (const size of ["large", "original"]) {
  await rm(new URL(`../out/posters/${size}/`, import.meta.url), {
    recursive: true,
    force: true,
  });
}
