import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateContent } from "../shared/content.mjs";

const dynasties = JSON.parse(readFileSync(new URL("../data/dynasties.json", import.meta.url)));
const dramas = JSON.parse(readFileSync(new URL("../data/dramas.json", import.meta.url)));

test("accepts the current catalog, including stories within a single year", () => {
  assert.equal(validateContent(dynasties, dramas), null);
});

test("reports malformed records and broken dynasty references", () => {
  assert.match(validateContent(dynasties, [{ ...dramas[0], episode_count: "40" }]), /episode_count/);
  assert.match(validateContent(dynasties, [{ ...dramas[0], dynasty_id: "unknown" }]), /unknown/);
  assert.match(validateContent(dynasties, [dramas[0], dramas[0]]), /重复/);
  assert.match(validateContent([{ ...dynasties[0], parent_id: "unknown" }], dramas), /unknown/);
  assert.match(validateContent([{ ...dynasties[0], parent_id: dynasties[0].id }], dramas), /循环/);
});

import { buildIndex, years } from "../shared/timeline.mjs";

test("catalog catches empty inputs, invalid links, unknown fields and invented dates", () => {
  assert.ok(validateContent([], []));
  const bad = { ...dramas[0], title: " ", story_start_year: 0, extra: 1,
    platforms: [{name: "test", url: "bad"}], poster_url: "/missing" };
  const errors = validateContent(dynasties, [bad]);
  for (const field of ["title", "story_start_year", "extra", "platforms", "poster_url"])
    assert.ok(errors.includes(field));
  assert.ok(validateContent(dynasties, [{ ...dramas[0], time_basis: "fictional" }]));
});

test("each published drama appears once in its closing era, ordered by ending", () => {
  const rows = buildIndex(dynasties, dramas);
  assert.deepEqual(rows.flatMap(r => r.dramas.map(d => d.id)).sort(), dramas.filter(d => d.dynasty_id !== "unassigned").map(d => d.id).sort());
  for (const row of rows) {
    for (const d of row.dramas) {
      let node = dynasties.find(n => n.id === d.dynasty_id);
      while (node.parent_id) node = dynasties.find(n => n.id === node.parent_id);
      assert.equal(row.dynasty.id, node.id);
    }
    const ends = row.dramas.map(d => d.story_end_year ?? d.period_end_year ??
      dynasties.find(n => n.id === d.dynasty_id).end_year ?? Infinity);
    assert.deepEqual(ends, [...ends].sort((a,b) => a-b));
  }
  assert.equal(years(744,744), "744年");
  assert.equal(years(-361,-338,"approximate"), "约 前361 – 前338年");
});

test("validate the ending, allowing earlier starts and overlapping eras", () => {
  const drama = dramas.find(d => d.title === "大宅门");
  assert.equal(validateContent(dynasties, [drama]), null);
  assert.match(validateContent(dynasties, [{ ...drama, dynasty_id: "qing" }]), /结局超出/);
  assert.match(validateContent(dynasties, [{ ...dramas[0], period_end_year: 2026 }]), /结局超出/);
  assert.ok(validateContent(dynasties, [{ ...drama, period_end_year: 1945 }]));
  const earlier = { ...drama, id: "earlier", story_start_year: 1912, story_end_year: 1917 };
  const period = { ...drama, id: "period", time_basis: "unknown", story_start_year: null,
    story_end_year: null, story_period: "北洋时期", period_end_year: 1928 };
  const entries = buildIndex(dynasties, [drama, period, earlier]).flatMap(r => r.dramas);
  assert.deepEqual(entries.map(d => d.id), ["earlier", "period", drama.id]);
  assert.equal(entries[1].story_end_year, null);
  assert.deepEqual(entries[2].periods, ["清", "民国"]);
});

test("historical finales take precedence over opening, narration and modern framing", () => {
  const entries = buildIndex(dynasties, dramas).flatMap(row => row.dramas);
  for (const [title, era, end] of [
    ["大秦赋", "秦", -221], ["楚汉传奇", "西汉", null],
    ["三国演义", "两晋", 280], ["新三国", "曹魏", 251],
    ["隋唐英雄传", "唐", null], ["隋唐演义", "唐", null],
    ["太平年", "北宋", 978], ["步步惊心", "清", null],
    ["延禧攻略", "清", null], ["走向共和", "民国", 1917],
    ["闯关东", "民国", 1932], ["大宅门", "民国", 1937],
    ["亮剑", "中华人民共和国", 1955],
  ]) {
    const drama = entries.find(d => d.title === title);
    assert.equal(drama.endingEra, era, title);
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
  assert.equal(byTitle("武林外传").dynasty_id, "ming");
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
  const [entry] = buildIndex(dynasties, [{ ...dramas[0], time_basis: "unknown",
    story_start_year: null, story_end_year: null, story_period: undefined }]).flatMap(row => row.dramas);
  assert.equal(entry.story_period, entry.endingEra);
});

test("rejects values that cannot be indexed and misleading dates or sources", () => {
  const d = dramas.find(d => d.time_basis === "recorded");
  for (const patch of [{ dynasty_id: " " + d.dynasty_id }, { time_basis: undefined },
    { sources: [] }, { sources: undefined }, { rating_date: "2099-01-01" },
    { platforms: [{ ...dramas[0].platforms[0], checked_at: "2099-01-01" }] },
    { platforms: [{ name: "腾讯视频", checked_at: "2022-01-01", url: "https://v.qq.com/search" }] }])
    assert.ok(validateContent(dynasties, [{ ...d, ...patch }]));
});
