import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildIndex } from "../../web/lib/catalog.mjs";
import { publicPath, publishedRows, siteOrigin } from "../../web/lib/urls.mjs";

const data = name => JSON.parse(readFileSync("data/" + name + ".json","utf8"));
test("published paths are unique and cover only public entries", () => {
  const rows = buildIndex(data("dynasties"), data("dramas"));
  const dramas = rows.flatMap(r => r.dramas);
  const visible = new Set(dramas.map(d => d.id));
  const linked = (file, field) => new Set(data(file).filter(l => visible.has(l.drama_id)).map(link => link[field]));
  const ids = linked("drama-people","person_id");
  const events = linked("drama-events","event_id");
  const people = data("people").filter(p => ids.has(p.key));
  const periods = publishedRows(rows, people, data("events").filter(e => events.has(e.id)));
  const paths = [
    ...dramas.map(d => publicPath("drama",d.id)), ...people.map(p => publicPath("person",p.key)),
    ...Array.from(events, id => publicPath("event",id)), ...periods.map(r => publicPath("dynasty",r.dynasty.id)),
  ];
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(!paths.includes("/dynasties/unassigned/"));
  assert.ok(paths.includes("/dynasties/three-kingdoms/"));
  assert.ok(paths.includes("/events/masu-shijieting/"));
  assert.throws(() => publicPath("event","missing"));
  console.log("公开实体", paths.length, "其中时期", periods.length);
});
test("canonical origin is configurable and excludes paths", () => {
  assert.equal(siteOrigin("https://example.org/"),"https://example.org");
  assert.throws(() => siteOrigin("https://example.org/path"));
});
