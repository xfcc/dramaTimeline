import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { Blob, Face } from "harfbuzzjs";
import subsetFont from "subset-font";

const data = name => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const fields = (rows, ...keys) => rows.flatMap(row => keys.map(key => row[key])).join("");
const dramas = data("dramas");
const eras = data("dynasties");
const cast = data("drama-people");
const links = data("drama-events");
const peopleIds = new Set(cast.map(row => row.person_id));
const eventIds = new Set(links.map(row => row.event_id));
const people = data("people").filter(row => peopleIds.has(row.key));
const events = data("events").filter(row => eventIds.has(row.id));
const sources = new Set(events.map(row => row.source_id));
const records = data("jiangshan-milestones").filter(row => sources.has(row.id));
const fixed = readdirSync("web/components", { recursive: true })
  .filter(path => path.endsWith(".tsx"))
  .map(path => readFileSync("web/components/" + path, "utf8").match(/[\p{Script=Han}]+/gu)?.join(""))
  .join("");
const common = " 0123456789·（）《》、，。？！：；—“”" + fixed;
const titles = fields(dramas, "title");
const names = fields(people, "zh", "courtesyZh") + fields(events, "title");
const history = fields(people, "descZh", "courtesyZh") + fields(records, "headline") +
  fields(dramas, "historical_anchor") + fields(eras, "context");
const narrative = fields(dramas, "core_tension") + fields(cast, "description") + fields(links, "description");

mkdirSync("web/public/fonts", { recursive: true });
copyFileSync("web/fonts/OFL.txt", "web/public/fonts/OFL.txt");
const fallback = new Set();
for (const [source, output, text] of [
  ["GenRyuMin2TC-M.otf", "GenRyuMin-Medium", titles + names + fields(eras, "name") + fields(cast, "character")],
  ["GenRyuMin2TC-SB.otf", "GenRyuMin-SemiBold", titles + names],
  ["ZhuqueFangsong-Regular.ttf", "ZhuqueFangsong-Context", fields(eras, "context")],
  ["ZhuqueFangsong-Regular.ttf", "ZhuqueFangsong-Regular", history],
  ["GenRyuMin2TC-R.otf", "GenRyuMin-Regular", narrative],
]) {
  const buffer = readFileSync("web/fonts/" + source);
  // Include unsupported historical characters in the next CSS fallback, then verify them.
  const content = output.endsWith("-Context") ? text : common + text;
  const chars = [...new Set(content + [...fallback].join(""))].filter(ch => !/[\r\n\t]/.test(ch));
  const supported = new Set(new Face(new Blob(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length))).collectUnicodes());
  const missing = chars.filter(ch => !supported.has(ch.codePointAt(0)));
  if (source.startsWith("Zhuque")) {
    for (const ch of missing) fallback.add(ch);
    if (missing.length) console.log("源流明体补字", missing.join(""));
  } else if (missing.length) throw new Error(output + " 缺字 " + missing.join(""));
  const result = await subsetFont(buffer, chars.join(""), { targetFormat: "woff2", preserveNameIds: [0, 13, 14] });
  writeFileSync("web/public/fonts/" + output + ".woff2", result);
  console.log(output, chars.length, "characters,", result.length, "bytes");
}
