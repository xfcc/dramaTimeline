#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node tools/checks/check-content.mjs
NAME="huaxia-content-$(date +%Y%m%d-%H%M%S)-$$.zip"
test ! -e "$NAME"
# Materialize the complete list first. zip otherwise silently skips missing inputs.
manifest=$(node --input-type=module <<'JS'
import fs from "node:fs";
import { POSTER_SIZES } from "./tools/posters/poster-assets.mjs";
console.log("data/dynasties.json");
console.log("data/dramas.json");
for (const file of ["events.json", "event-slugs.json", "drama-events.json", "event-review-gaps.json",
  "people.json", "drama-people.json", "people-source.json", "people-review-notes.json", "人物目录.md",
  "jiangshan-milestones.json", "jiangshan-source.json", "LICENSE-jiangshan.txt", "事件目录.md"]) {
  console.log("data/" + file);
}
for (const d of JSON.parse(fs.readFileSync("data/dramas.json"))) {
  if (!d.poster_url) continue;
  for (const size of [...POSTER_SIZES.map(s => s.name), "original"]) {
    console.log("public/posters/" + size + "/" + d.id + ".webp");
  }
}
JS
)
# Store already-compressed images as-is. Require all files, including originals.
# Keep public/posters/ in the archive even though the site now lives in web/.
mkdir -p .cache
grep '^data/' <<< "$manifest" | zip -q -MM ".cache/$NAME" -@
grep '^public/' <<< "$manifest" | (cd web && zip -q -MM -n .webp "../.cache/$NAME" -@)
mv ".cache/$NAME" "$NAME"
echo "已生成: $PWD/$NAME"
