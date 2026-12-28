import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { POSTER_SIZES } from "./poster-assets.mjs";
import { validateContent } from "../shared/content.mjs";
import { buildIndex, warnings } from "../shared/timeline.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const dynasties = JSON.parse(read("data/dynasties.json"));
const dramas = JSON.parse(read("data/dramas.json"));
const error = validateContent(dynasties, dramas);
if (error) throw new Error(error);

const css = read("src/app/globals.css");
for (const d of dynasties) {
  if (!css.includes(d.color.slice(4,-1) + ":")) throw new Error("未定义颜色 " + d.color);
}
const base = process.argv.includes("--export") ? "out" : "public";
const entries = base === "out" ? buildIndex(dynasties, dramas).flatMap(row => row.dramas) : dramas;
if (base === "out") {
  const catalog = JSON.parse(read("out/events.json"));
  for (const [key, filename] of Object.entries({
    events: "events", links: "drama-events", sources: "jiangshan-milestones", origin: "jiangshan-source",
  })) {
    if (JSON.stringify(catalog[key]) !== JSON.stringify(JSON.parse(read("data/" + filename + ".json"))))
      throw new Error("历史事件导出不一致：" + filename);
  }
  if (catalog.license !== read("data/LICENSE-jiangshan.txt")) throw new Error("缺少江山时序许可");
  const people = JSON.parse(read("out/people.json"));
  for (const [key, filename] of Object.entries({
    people: "people", links: "drama-people", origin: "people-source",
  })) {
    if (JSON.stringify(people[key]) !== JSON.stringify(JSON.parse(read("data/" + filename + ".json"))))
      throw new Error("历史人物导出不一致：" + filename);
  }
  if (people.license !== catalog.license) throw new Error("人物资料缺少江山时序许可");
  const html = read("out/index.html");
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
    const bytes = readFileSync(new URL("../" + path, import.meta.url));
    const image = sharp(bytes);
    const meta = await image.metadata();
    if (meta.format !== "webp" || meta.width !== width || meta.height !== height)
      throw new Error(path + " 应为 " + width + "×" + height + " WebP");
    if (base === "public" && name === "medium") {
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (posters.has(hash)) console.warn("海报重复，请核对：" + posters.get(hash) + "、" + d.title);
      posters.set(hash, d.title);
    }
  }
}
if (base === "public") {
  const notes = warnings(dramas);
  if (notes.length) console.warn("内容待核对：", notes.join("；"));
}
console.log(base, entries.length, "部剧校验通过");
