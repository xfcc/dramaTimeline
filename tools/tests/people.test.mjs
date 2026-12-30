import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = name => JSON.parse(readFileSync("data/" + name + ".json", "utf8"));
const people = read("people");
const links = read("drama-people");

test("江山时序人物档案与锁定源版本一致", () => {
  const source = read("people-source");
  const eras = new Set(read("dynasties").map(e => e.id));
  assert.ok(read("jiangshan-source").url.includes(source.commit));
  assert.equal(people.length, 216);
  assert.equal(new Set(people.map(p => p.key)).size, 216);
  assert.equal(people.filter(p => p.spanUnknown).length, 35);
  for (const p of people) {
    assert.ok(eras.has(p.dynasty_id) && p.zh && p.descZh);
    assert.ok(source[p.profileFile].url.includes(source.commit));
    assert.ok(p.profileLine > 0 && p.detailLine > 0);
  }
  assert.equal(createHash("sha256").update(JSON.stringify(people)).digest("hex"),
    "5344a1a72d339711be75e1dbb225771c1b9495e5766548d5712adb9feb5557fc");
});

test("剧集按版本绑定人物，保留剧中称呼与出场依据", () => {
  const dramas = read("dramas");
  const archived = new Set(dramas.map(d => d.id));
  const ids = new Set(dramas.filter(d => d.dynasty_id !== "unassigned").map(d => d.id));
  assert.equal(ids.size, 629);
  const pairs = new Set();
  for (const l of links) {
    const key = l.drama_id + "/" + l.person_id;
    assert.ok(archived.has(l.drama_id) && people.some(p => p.key === l.person_id), key);
    assert.ok(!pairs.has(key), key);
    pairs.add(key);
    assert.ok(l.description && l.character);
    assert.ok(["核心人物","重要人物","出场人物"].includes(l.role));
    assert.deepEqual(Object.keys(l).sort(), ["character", "description", "drama_id", "person_id", "role", "sources"]);
    assert.ok(l.sources.length && l.sources.every(s => new URL(s).protocol === "https:"));
  }
  assert.equal(new Set(links.map(l => l.drama_id)).size, 265);
  assert.equal(new Set(links.map(l => l.person_id)).size, 159);
  assert.equal(pairs.size, 640);
  const notes = read("people-review-notes");
  const linked = new Set(links.map(l => l.drama_id));
  assert.equal(new Set(notes.map(r => r.drama_id)).size, notes.length);
  for (const r of notes) {
    assert.ok(ids.has(r.drama_id) && r.reason.trim());
    assert.equal(r.status, linked.has(r.drama_id) ? "partial" : "unlinked");
    assert.ok(r.sources.length && r.sources.every(s => new URL(s).protocol === "https:"));
  }
  assert.deepEqual(new Set([...linked].filter(id => ids.has(id)).concat(notes.map(r => r.drama_id))), ids);
});

test("异名可归一，冒名、原型与删减戏份不直接关联", () => {
  const dramas = read("dramas");
  const has = (title,name) => links.some(l =>
    l.drama_id === dramas.find(d => d.title === title).id &&
    l.person_id === people.find(p => p.zh === name).key);
  assert.ok(has("太平年","柴荣"));
  assert.ok(has("孝庄秘史","袁崇焕"));
  assert.ok(has("鹿鼎记","李自成"));
  assert.ok(has("长安的荔枝","杜甫"));
  assert.ok(has("长安十二时辰","唐玄宗"));
  assert.ok(!has("轩辕剑之天之痕","李渊"));
  assert.ok(!has("楚汉传奇","陈胜"));
  assert.ok(!has("风起洛阳","武则天"));
  assert.ok(!has("寻秦记","秦始皇"));
  assert.ok(!has("女医明妃传","于谦"));
  assert.ok(!has("苍穹之昴","李鸿章"));
  assert.deepEqual(links.filter(l => l.person_id === "zhugeliang").map(l => l.drama_id).sort(),
    ["sanguoyanyi", "xinsanguo", "huxiaolongyin", "fengqilongxi", "zhugeliang1985", "wushenzhaozilong2016"].sort());
  assert.ok(!links.some(l => l.drama_id === "wumeiniangchuanqi" && l.character === "李牧"));
});
