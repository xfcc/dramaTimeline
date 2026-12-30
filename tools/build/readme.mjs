import { readFileSync, writeFileSync } from "node:fs";
import { buildIndex } from "../../web/lib/catalog.mjs";
import { publishedRows } from "../../web/lib/urls.mjs";

const read = name => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const rows = buildIndex(read("dynasties"), read("dramas"));
const ids = new Set(rows.flatMap(row => row.dramas.map(d => d.id)));
const personIds = new Set(read("drama-people").filter(link => ids.has(link.drama_id)).map(link => link.person_id));
const eventIds = new Set(read("drama-events").filter(link => ids.has(link.drama_id)).map(link => link.event_id));
const people = read("people").filter(person => personIds.has(person.key));
const events = read("events").filter(event => eventIds.has(event.id));
const periods = publishedRows(rows, people, events);
const summary = `目前展示 ${ids.size} 部电视剧，横跨 ${periods.length} 个历史时期。可以从剧中查到 ${people.length} 位历史人物和 ${events.length} 个历史事件。`;

const file = "README.md";
const original = readFileSync(file, "utf8");
const start = "<!-- catalog:start -->";
const end = "<!-- catalog:end -->";
if (original.split(start).length !== 2 || original.split(end).length !== 2 ||
    original.indexOf(end) < original.indexOf(start)) {
  throw new Error("README.md 需要一对完整的 catalog 标记");
}
const updated = original.slice(0, original.indexOf(start) + start.length) +
  "\n" + summary + "\n" + original.slice(original.indexOf(end));
if (updated !== original) {
  if (process.argv.includes("--check")) {
    throw new Error("README.md 收录统计已过期，请运行 npm run readme 并提交更新");
  }
  writeFileSync(file, updated);
}
console.log(summary);
