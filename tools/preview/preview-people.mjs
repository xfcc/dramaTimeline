import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { buildArchiveIndex } from "../../web/lib/timeline.mjs";

const read = name => JSON.parse(readFileSync("data/" + name + ".json", "utf8"));
const links = read("drama-people");
const eras = read("dynasties");
const ids = new Set(links.map(l=>l.drama_id));
const dramas = buildArchiveIndex(eras, read("dramas")).flatMap(row=>row.dramas)
  .map(d=>({
    id:d.id, title:d.title, era:d.mainEra, year:d.release_year, episodes:d.episode_count,
    intro:d.historical_anchor,
    poster:"data:image/webp;base64,"+readFileSync("web/public"+d.thumbnail_url).toString("base64"),
  }));
const payload = { eras, dramas, links, notes:read("people-review-notes"), people:read("people"), source:read("people-source"),
  license:readFileSync("data/LICENSE-jiangshan.txt","utf8") };
const html = readFileSync("tools/preview/people-preview.html","utf8")
  .replace("/*PAYLOAD*/",()=>JSON.stringify(payload).replaceAll("<","\\u003c"));
const folder = "docs/knowledge/reviews";
mkdirSync(folder,{recursive:true});
writeFileSync(folder+"/people-preview.html",html);
console.log(dramas.length,"部剧",ids.size,"部已关联",links.length,"条关联",new Set(links.map(l=>l.person_id)).size,"位出场人物");

const persons = new Map(payload.people.map(p => [p.key, p.zh]));
const notes = new Map(payload.notes.map(r => [r.drama_id, r]));
const report = [
  "# 华夏剧典 · 人物核查清单",
  "",
  `按时间轴核查 ${dramas.length} 部，${ids.size} 部关联 ${new Set(links.map(l=>l.person_id)).size} 位人物，合计 ${links.length} 条。其余 ${dramas.length-ids.size} 部暂未确认。`,
  "",
  "依据公开角色资料和剧情核查，未逐集核看片尾。括号内为剧中异名。未收录和未确认的角色不计入关联数。",
  "",
];
const refs = urls => urls.map((url,i) => `[资料 ${i+1}](<${url}>)`).join(" · ");
for (const [i, d] of dramas.entries()) {
  const rows = links.filter(l => l.drama_id === d.id);
  const note = notes.get(d.id);
  report.push(`## ${i+1}. ${d.title}（${d.year}） · ${d.era} · ${rows.length} 人`, "");
  for (const l of rows) {
    const name = persons.get(l.person_id);
    const alias = l.character === name ? "" : `（${l.character}）`;
    report.push(`- **${name}${alias}** · ${l.role} · ${l.description} ${refs(l.sources)}`);
  }
  if (note) report.push("", `> ${note.reason} ${refs(note.sources)}`);
  report.push("");
}
writeFileSync(folder+"/people-audit.md", report.join("\n"));
