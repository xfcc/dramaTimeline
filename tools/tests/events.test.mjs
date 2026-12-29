import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const read = name => JSON.parse(readFileSync(new URL("../../data/" + name + ".json", import.meta.url)));
const sources = read("jiangshan-milestones");
const events = read("events");
const links = read("drama-events");
const dramas = read("dramas");
const eras = read("dynasties");

test("every timeline version has plot links or a documented review gap", () => {
  const gaps = read("event-review-gaps");
  const reviewed = new Set(links.map(l => l.drama_id));
  for (const gap of gaps) {
    assert.ok(!reviewed.has(gap.drama_id), gap.drama_id);
    assert.ok(gap.reason.trim());
    assert.equal(new URL(gap.source).protocol, "https:");
    reviewed.add(gap.drama_id);
  }
  assert.deepEqual(reviewed, new Set(dramas.filter(d => d.dynasty_id !== "unassigned").map(d => d.id)));
});

test("atlas snapshot and complete coverage of original milestones", () => {
  assert.equal(sources.length, 588);
  assert.equal(new Set(sources.map(s => s.period)).size, 18);
  assert.equal(createHash("sha256").update(JSON.stringify(sources)).digest("hex"), "e64c36715a9b488c90e68740ca0003baa519544586cbe6d720962f58a32a611c");
  assert.equal(new Set(sources.map(s => s.id)).size, sources.length);
  assert.deepEqual(new Set(events.map(e => e.source_id)), new Set(sources.map(s => s.id)));
  assert.equal(new Set(events.map(e => e.id)).size, events.length);
  for (const event of events) {
    const era = eras.find(d => d.id === event.dynasty_id);
    assert.ok(event.title.trim() && event.id && Number.isInteger(event.year) && event.year !== 0);
    assert.ok(era.start_year !== null && event.year >= era.start_year && event.year <= (era.end_year ?? Infinity), event.title);
  }
  assert.deepEqual(events.filter(e => e.source_id === "js-roc-1935").map(e => e.year), [1935,1935,1936]);
  assert.equal(events.find(e => e.title === "荆轲刺秦王").year, -227);
});

test("event links identify one version and supply plot evidence independently of the era", () => {
  assert.equal(new Set(links.map(l => l.drama_id + ":" + l.event_id)).size, links.length);
  for (const link of links) {
    const d = dramas.find(d => d.id === link.drama_id);
    assert.ok(d && d.dynasty_id !== "unassigned" && events.some(e => e.id === link.event_id));
    assert.ok(["核心事件", "重要情节", "历史背景"].includes(link.role));
    assert.ok(link.description.trim() && (link.episodes.length || link.note));
    assert.ok(link.episodes.every((n,i) => Number.isInteger(n) && n > (link.episodes[i-1] ?? 0) && n <= d.episode_count));
    for (const url of [link.source, ...link.additional_sources ?? []]) assert.equal(new URL(url).protocol,"https:");
  }
  const street = links.filter(l => l.event_id === "js-sanguo-228-2");
  assert.ok(street.length >= 3 && street.some(l => l.role === "历史背景"));
});
