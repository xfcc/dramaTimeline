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
  assert.match(validateContent([{ ...dynasties[0], parent_id: "unknown" }], []), /unknown/);
  assert.match(validateContent([{ ...dynasties[0], parent_id: dynasties[0].id }], []), /循环/);
});
