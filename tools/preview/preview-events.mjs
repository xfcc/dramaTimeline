import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { buildArchiveIndex, years } from "../../web/lib/timeline.mjs";

const read = name => JSON.parse(readFileSync("data/" + name + ".json", "utf8"));
const links = read("drama-events");
const gaps = new Map(read("event-review-gaps").map(g => [g.drama_id, g]));
const eras = read("dynasties");
const dramas = buildArchiveIndex(eras, read("dramas")).flatMap(row => row.dramas)
  .map(d => ({
    gap: gaps.get(d.id), count: links.filter(l => l.drama_id === d.id).length,
    id: d.id, title: d.title, version: d.release_year, era: d.mainEra,
    period: years(d.story_start_year, d.story_end_year, d.time_basis, d.story_period),
    intro: d.historical_anchor,
    poster: "data:image/webp;base64," + readFileSync("web/public" + d.thumbnail_url).toString("base64"),
  }));
const payload = { eras, dramas, links, events: read("events"), sources: read("jiangshan-milestones"),
  origin: read("jiangshan-source"), license: readFileSync("data/LICENSE-jiangshan.txt","utf8") };
const html = readFileSync("tools/preview/event-preview.html","utf8")
  .replace("/*PAYLOAD*/", () => JSON.stringify(payload).replaceAll("<", "\\u003c"));
const folder = "docs/knowledge/reviews";
mkdirSync(folder, { recursive: true });
writeFileSync(folder + "/event-preview.html", html);
