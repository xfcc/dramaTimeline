// Crawl only exported HTML. Neither the Next payload nor JavaScript counts as a link.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import htmlParser from "next/dist/compiled/node-html-parser/index.js";
import { publicPath, siteOrigin } from "../../web/lib/urls.mjs";

const origin = siteOrigin();
const read = path => readFileSync("web/out" + path, "utf8");
const sitemap = Array.from(read("/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
const files = readdirSync("web/out", { recursive: true }).filter(f => statSync("web/out/" + f).isFile());
const pages = files.filter(f => f.endsWith("index.html") && !/^(404|_not-found)\//.test(f))
  .map(f => "/" + f.slice(0, -"index.html".length));
assert.deepEqual(sitemap.sort(), pages.map(p => origin + p).sort(), "站点地图与 HTML 不一致");
assert.ok(read("/robots.txt").includes("Sitemap: " + origin + "/sitemap.xml"));
const queue = new Set(["/"]);
const titles = new Set(), descriptions = new Set(), graph = new Map();
let edges = 0, html = 0, gzip = 0;
for (const path of queue) {
  const raw = read(path + "index.html");
  html += Buffer.byteLength(raw);
  gzip += gzipSync(raw).length;
  const doc = htmlParser.parse(raw);
  const one = selector => {
    const nodes = doc.querySelectorAll(selector);
    assert.equal(nodes.length, 1, path + " " + selector);
    return nodes[0];
  };
  const meta = key => one('head meta[' + (key.startsWith("og:") ? "property" : "name") + '="' + key + '"]').getAttribute("content");
  const title = one("head title").text, description = meta("description");
  assert.ok(one("h1").text.trim() && title && description && !titles.has(title) && !descriptions.has(description), path);
  titles.add(title);
  descriptions.add(description);
  assert.equal(one('head link[rel="canonical"]').getAttribute("href"), origin + path);
  assert.equal(meta("og:url"), origin + path);
  assert.equal(meta("og:title"), title);
  assert.equal(meta("og:description"), description);
  assert.equal(meta("twitter:title"), title);
  assert.ok(!doc.querySelector('meta[name="robots"]')?.getAttribute("content").includes("noindex"), path);
  const image = new URL(meta("og:image"));
  assert.equal(image.origin, origin);
  assert.ok(files.includes(image.pathname.slice(1)), path + " 分享图不存在");
  for (const img of doc.querySelectorAll("img")) {
    assert.ok(img.getAttribute("alt") && files.includes(img.getAttribute("src").slice(1)), path + " 海报");
  }
  for (const el of doc.querySelectorAll('script[src], link[rel="stylesheet"]')) {
    const asset = el.getAttribute("src") || el.getAttribute("href");
    assert.ok(files.includes(decodeURIComponent(new URL(asset,origin).pathname.slice(1))), path + " → " + asset);
  }
  const links = new Set();
  for (const a of doc.querySelectorAll("a")) {
    const href = a.getAttribute("href");
    assert.ok(href && (a.text.trim() || a.getAttribute("aria-label")?.trim()), path + " 空链接");
    if (new URL(href, origin + path).origin !== origin) continue;
    assert.ok(pages.includes(href), path + " → " + href);
    links.add(href);
    queue.add(href);
  }
  graph.set(path, links);
  edges += links.size;
  const schema = JSON.parse(one('script[type="application/ld+json"]').innerHTML);
  const page = schema["@graph"][1];
  assert.equal(page.url, origin + path);
  assert.equal(page.name, title);
  assert.equal(page.description, description);
  assert.ok(page.mainEntity["@type"]);
  if (path !== "/") {
    const crumbs = page.breadcrumb.itemListElement;
    assert.equal(crumbs.at(-1).item, page.url);
    for (const c of crumbs) assert.ok(sitemap.includes(c.item));
  }
  for (const item of page.mainEntity.itemListElement ?? []) {
    assert.ok(links.has(new URL(item.url).pathname), path + " 缺少目录链接 " + item.url);
  }
}
assert.deepEqual(queue, new Set(pages), "首页无法到达的页面");
for (const kind of ["person", "event"]) {
  const { links } = JSON.parse(read(kind === "person" ? "/people.json" : "/events.json"));
  for (const row of links) {
    const drama = publicPath("drama", row.drama_id);
    const detail = publicPath(kind, row[kind + "_id"]);
    assert.ok(graph.get(drama)?.has(detail) && graph.get(detail)?.has(drama), drama + " ↔ " + detail);
  }
}
const bytes = files.reduce((sum, f) => sum + statSync("web/out/" + f).size, 0);
console.log({ pages: queue.size, internalEdges: edges, htmlBytes: html, gzipHtmlBytes: gzip, exportBytes: bytes });
