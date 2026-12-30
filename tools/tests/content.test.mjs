import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateContent } from "../../web/lib/content.mjs";

const dynasties = JSON.parse(readFileSync(new URL("../../data/dynasties.json", import.meta.url)));
const linked = new Set(JSON.parse(readFileSync(new URL("../../data/drama-people.json", import.meta.url))).map(l => l.drama_id));
const dramas = JSON.parse(readFileSync(new URL("../../data/dramas.json", import.meta.url)));

test("accepts the current catalog, including stories within a single year", () => {
  assert.equal(validateContent(dynasties, dramas), null);
});

test("reports malformed records and broken dynasty references", () => {
  assert.match(validateContent(dynasties, [{ ...dramas[0], episode_count: "40" }]), /episode_count/);
  assert.match(validateContent(dynasties, [{ ...dramas[0], dynasty_id: "unknown" }]), /unknown/);
  assert.match(validateContent(dynasties, [dramas[0], dramas[0]]), /重复/);
  assert.match(validateContent(dynasties, [{ ...dramas[0], polities: [] }]), /缺少相关政权/);
  assert.match(validateContent(dynasties, [{ ...dramas[0], polities: ["秦", "秦"] }]), /重复/);
  assert.match(validateContent([dynasties[0], dynasties[2]], dramas), /分界/);
});

import { buildIndex } from "../../web/lib/catalog.mjs";
import { buildArchiveIndex, years } from "../../web/lib/timeline.mjs";

test("catalog catches empty inputs, invalid links, unknown fields and invented dates", () => {
  assert.ok(validateContent([], []));
  const bad = { ...dramas[0], title: " ", story_start_year: 0, extra: 1,
    platforms: [{name: "test", url: "bad"}], poster_url: "/missing" };
  const errors = validateContent(dynasties, [bad]);
  for (const field of ["title", "story_start_year", "extra", "platforms", "poster_url"])
    assert.ok(errors.includes(field));
  assert.ok(validateContent(dynasties, [{ ...dramas[0], time_basis: "fictional" }]));
});

test("each published drama appears once in its main era, ordered by narrative focus", () => {
  const rows = buildIndex(dynasties, dramas);
  assert.deepEqual(rows.flatMap(r => r.dramas.map(d => d.id)).sort(), dramas.filter(d => linked.has(d.id) && d.dynasty_id !== "unassigned" &&
    ((d.douban_rating >= 7.5 && d.douban_rating_count >= 5000) || d.douban_rating_count > 50000)).map(d => d.id).sort());
  for (const row of rows) {
    for (const d of row.dramas) {
      assert.equal(row.dynasty.id, d.dynasty_id);
    }
    const ranks = row.dramas.map(d => d.display_order);
    assert.deepEqual(ranks, [...ranks].sort((a,b) => a-b));
  }
  assert.equal(years(744,744), "744年");
  assert.equal(years(-361,-338,"approximate"), "约 前361 – 前338年");
});

test("main era must intersect a dated story, but can exclude both endpoints", () => {
  const drama = dramas.find(d => d.title === "三国演义");
  assert.equal(validateContent(dynasties, [drama]), null);
  for (const dynasty_id of ["qin", "qing"])
    assert.match(validateContent(dynasties, [{ ...drama, dynasty_id }]), /没有交集/);
  assert.match(validateContent(dynasties, [{ ...drama, display_order: undefined }]), /display_order/);
  assert.ok(validateContent(dynasties, [{ ...drama, period_end_year: 280 }]));
  const entries = buildArchiveIndex(dynasties, [...dramas].reverse()).flatMap(r => r.dramas);
  const index = title => entries.findIndex(d => d.title === title);
  assert.ok(index("三国演义") < index("风起陇西"));
  assert.ok(index("亮剑") >= 0);
  assert.ok(index("亮剑") < index("北平无战事"));
  assert.deepEqual(entries[index("大宅门")].periods, ["清", "民国"]);
  assert.equal(entries[index("如懿传")].main_period, "乾隆朝");
});

test("cross-era narratives keep their full dates independently of their main setting", () => {
  const entries = buildArchiveIndex(dynasties, dramas).flatMap(row => row.dramas);
  for (const [title, era, end] of [
    ["大秦赋", "战国", -221], ["寻秦记", "战国", null],
    ["楚汉传奇", "秦与楚汉之争", null], ["汉刘邦", "秦与楚汉之争", null],
    ["三国演义", "三国", 280], ["新三国", "三国", 251],
    ["大军师司马懿之军师联盟", "东汉", null], ["大军师司马懿之虎啸龙吟", "三国", null],
    ["隋唐英雄传", "隋", null], ["隋唐演义", "隋", null],
    ["太平年", "五代十国", 978], ["步步惊心", "清", null],
    ["延禧攻略", "清", null], ["走向共和", "清", 1917],
    ["闯关东", "民国", 1932], ["大宅门", "清", 1937],
    ["亮剑", "民国", 1955],
  ]) {
    const drama = entries.find(d => d.title === title);
    assert.equal(drama.mainEra, era, title);
    assert.equal(drama.story_end_year, end, title);
  }
});

test("sourced catalog separates known periods from dates", () => {
  const entries = buildIndex(dynasties, dramas).flatMap(row => row.dramas);
  for (const d of entries) {
    assert.ok(d.sources?.length, d.title);
    assert.equal(new Set(d.sources).size, d.sources.length);
    if (d.story_start_year == null) assert.deepEqual(d.periods, []);
    assert.ok(!d.periods.some(name => ["架空世界", "朝代待考"].includes(name)));
  }
  assert.equal(years(null, null, "unknown", "战国"), "战国");
  const byTitle = title => entries.find(d => d.title === title);
  assert.equal(byTitle("贞观之治").story_start_year, 620);
  assert.equal(byTitle("长征").story_end_year, 1935);
  assert.equal(byTitle("笑傲江湖"), undefined);
  assert.equal(dramas.find(d => d.title === "武林外传").dynasty_id, "ming");
});

test("rejects the legacy fictional group even with invented years", () => {
  const group = { ...dynasties[0], id: "fictional", name: "架空世界" };
  const entry = { ...dramas[0], dynasty_id: group.id };
  assert.match(validateContent([...dynasties, group], [entry]), /完全架空/);
  assert.match(validateContent(dynasties, [entry]), /fictional/);
});

test("ratings require a dated Douban subject specific to the version", () => {
  const show = dramas.find(d => d.douban_rating !== null);
  for (const patch of [
    { rating_date: undefined }, { rating_date: "2026-02-30" },
    { rating_source: undefined }, { rating_source: "https://movie.douban.com/" },
    { douban_rating: null },
  ]) assert.ok(validateContent(dynasties, [{ ...show, ...patch }]));
  assert.match(validateContent(dynasties, [show, { ...show, id: "remake", poster_url: null }]), /同一豆瓣条目/);
  assert.equal(validateContent(dynasties, [{ ...show, douban_rating: null,
    douban_rating_count: null, rating_source: undefined, rating_date: undefined }]), null);
});

test("watch links require a matching provider, dated HTTPS entry and no duplicates", () => {
  const p = { name: "腾讯视频", url: "https://v.qq.com/x/cover/example.html", checked_at: "2026-12-17" };
  const check = platforms => validateContent(dynasties, [{ ...dramas[0], platforms }]);
  assert.equal(check([]), null);
  assert.equal(check([p]), null);
  assert.match(check([p, p]), /重复/);
  for (const patch of [{ checked_at: undefined }, { checked_at: "2026-02-30" }, { name: "优酷" },
    { url: "https://v.qq.com/" }, { url: "http://v.qq.com/x" }, { url: "https://v.qq.com.example.org/x" }])
    assert.match(check([{ ...p, ...patch }]), /platforms/);
});

test("only historical eras are published, even when an unassigned drama has dates", () => {
  const rows = buildIndex(dynasties, [{ ...dramas[0], dynasty_id: "unassigned" }]);
  assert.ok(rows.every(row => row.dynasty.start_year !== null && row.dramas.length === 0));
  const [entry] = buildIndex(dynasties, [{ ...dramas.find(d => d.id === "sanguoyanyi"), time_basis: "unknown",
    story_start_year: null, story_end_year: null, story_period: undefined }]).flatMap(row => row.dramas);
  assert.equal(entry.story_period, entry.mainEra);
});

test("rejects values that cannot be indexed and misleading dates or sources", () => {
  const d = dramas.find(d => d.time_basis === "recorded");
  for (const patch of [{ dynasty_id: " " + d.dynasty_id }, { time_basis: undefined },
    { sources: [] }, { sources: undefined }, { rating_date: "2099-01-01" },
    { platforms: [{ ...dramas[0].platforms[0], checked_at: "2099-01-01" }] },
    { platforms: [{ name: "腾讯视频", checked_at: "2022-01-01", url: "https://v.qq.com/search" }] }])
    assert.ok(validateContent(dynasties, [{ ...d, ...patch }]));
});

test("periods follow the atlas while polities can coexist and span periods", () => {
  const rows = buildArchiveIndex(dynasties, [...dramas].reverse());
  assert.deepEqual(rows.map(r => r.dynasty.start_year),
    [-770, -403, -221, -202, 25, 220, 280, 317, 420, 581, 618, 907, 960, 1127, 1279, 1368, 1644, 1912, 1949]);
  const song = rows.find(r => r.dynasty.id === "southernSong").dramas;
  const names = song.map(d => d.title);
  assert.ok(names.indexOf("成吉思汗") >= 0);
  assert.equal(names.indexOf("成吉思汗") + 1, names.indexOf("射雕英雄传"));
  assert.ok(names.indexOf("射雕英雄传") < names.indexOf("神雕侠侣"));
  const khan = song.find(d => d.title === "成吉思汗");
  assert.deepEqual(khan.polities, ["蒙古诸部", "大蒙古国"]);
  assert.deepEqual(khan.periods, ["南宋"]);
  const wu = rows.flatMap(r => r.dramas).find(d => d.title === "太平年");
  assert.deepEqual(wu.periods, ["五代十国", "北宋"]);
  assert.ok(wu.polities.includes("吴越"));
});

test("either Douban threshold restores a hidden drama without changing its identity", () => {
  const drama = { ...dramas.find(d => d.id === "sanguoyanyi"), douban_rating: 7.4, douban_rating_count: 50000 };
  const ids = patch => buildIndex(dynasties, [{ ...drama, ...patch }]).flatMap(r => r.dramas.map(d => d.id));
  assert.deepEqual(ids({ id: "unlinked", douban_rating: 9, douban_rating_count: 80000 }), []);
  assert.deepEqual(ids({ id: "liangjian", douban_rating: 9, douban_rating_count: 80000 }), []);
  assert.deepEqual(ids({}), []);
  assert.deepEqual(ids({ douban_rating: null, douban_rating_count: null }), []);
  assert.deepEqual(ids({ douban_rating: 9.8, douban_rating_count: 4999 }), []);
  assert.deepEqual(ids({ douban_rating: 7.5, douban_rating_count: 5000 }), [drama.id]);
  assert.deepEqual(ids({ douban_rating: 7.5 }), [drama.id]);
  assert.deepEqual(ids({ douban_rating_count: 50001 }), [drama.id]);
  assert.deepEqual(ids({ douban_rating: 9, douban_rating_count: 80000 }), [drama.id]);
});
