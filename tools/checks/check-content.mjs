import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { POSTER_SIZES } from "../posters/poster-assets.mjs";
import { publicPath } from "../../web/lib/urls.mjs";
import { validateContent } from "../../web/lib/content.mjs";
import { buildIndex } from "../../web/lib/catalog.mjs";
import { warnings } from "../../web/lib/timeline.mjs";

const read = file => readFileSync(new URL("../../" + file, import.meta.url), "utf8");
const dynasties = JSON.parse(read("data/dynasties.json"));
const dramas = JSON.parse(read("data/dramas.json"));
const error = validateContent(dynasties, dramas);
if (error) throw new Error(error);

const css = read("web/app/globals.css");
for (const d of dynasties) {
  if (!css.includes(d.color.slice(4,-1) + ":")) throw new Error("未定义颜色 " + d.color);
}
const exported = process.argv.includes("--export");
const base = exported ? "web/out" : "web/public";
const entries = exported ? buildIndex(dynasties, dramas).flatMap(row => row.dramas) : dramas;
if (exported) {
  const data = name => JSON.parse(read("data/" + name + ".json"));
  const license = read("data/LICENSE-jiangshan.txt");
  const visible = new Set(entries.map(d => d.id));
  const timeline = JSON.parse(read(base + "/timeline.json")).flatMap(row => row.dramas);
  if (JSON.stringify(timeline) !== JSON.stringify(entries)) throw new Error("时间轴数据与公开剧集不一致");
  for (const drama of dramas.filter(d => !visible.has(d.id))) {
    const paths = [publicPath("drama", drama.id), ...POSTER_SIZES.map(s => "/posters/" + s.name + "/" + drama.id + ".webp")];
    if (paths.some(path => existsSync(base + path))) throw new Error("导出含隐藏剧集：" + drama.title);
  }
  const eventLinks = data("drama-events").filter(l => visible.has(l.drama_id));
  const personLinks = data("drama-people").filter(l => visible.has(l.drama_id));
  const events = data("events").filter(e => eventLinks.some(l => l.event_id === e.id));
  const sources = data("jiangshan-milestones").filter(s => events.some(e => e.source_id === s.id));
  const people = data("people").filter(p => personLinks.some(l => l.person_id === p.key));
  const expected = {
    events: { events, links: eventLinks, sources, origin: data("jiangshan-source"), license },
    people: { people, links: personLinks, origin: data("people-source"), license },
  };
  for (const [name, catalog] of Object.entries(expected)) {
    if (JSON.stringify(JSON.parse(read(base + "/" + name + ".json"))) !== JSON.stringify(catalog))
      throw new Error("剧集关联目录导出不一致：" + name);
  }
  const html = read(base + "/index.html");
  const cards = Array.from(html.matchAll(/data-drama-id="([^"]+)"/g), match => match[1]);
  if (cards.length !== entries.length || entries.some((d, i) => cards[i] !== d.id))
    throw new Error("导出首页的剧集与时间轴不一致");
  if (/待考|<select\b|type="search"/.test(html)) throw new Error("时间轴含未公开内容或筛选控件");
}
const posters = new Map();
for (const d of entries) {
  if (!d.poster_url) continue;
  for (const {name, width, height} of POSTER_SIZES) {
    const path = base + d.poster_url.replace("/medium/", "/" + name + "/");
    const bytes = readFileSync(new URL("../../" + path, import.meta.url));
    const image = sharp(bytes);
    const meta = await image.metadata();
    if (meta.format !== "webp" || meta.width !== width || meta.height !== height)
      throw new Error(path + " 应为 " + width + "×" + height + " WebP");
    if (!exported && name === "medium") {
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (posters.has(hash)) console.warn("海报重复，请核对：" + posters.get(hash) + "、" + d.title);
      posters.set(hash, d.title);
    }
  }
}
if (!exported) {
  const notes = warnings(dramas);
  if (notes.length) console.warn("内容待核对：", notes.join("；"));
}
console.log(base, entries.length, "部剧校验通过");
