// Optional local benchmark. Resolve Playwright from the project or NODE_PATH.
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { once } from "node:events";

const { chromium } = createRequire(import.meta.url)("playwright");
const types = {
  html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css",
  webp: "image/webp", svg: "image/svg+xml",
};
const files = new Map();
let total = 0;
for (const name of readdirSync("out", { recursive: true })) {
  const file = join("out", name);
  if (!statSync(file).isFile()) continue;
  const raw = readFileSync(file);
  const ext = name.split(".").pop();
  const zip = ["html", "js", "css"].includes(ext);
  total += raw.length;
  files.set("/" + name.replaceAll("\\", "/"), {
    body: zip ? gzipSync(raw) : raw, type: types[ext] ?? "application/octet-stream", zip,
  });
}
console.log({ total, html: statSync("out/index.html").size, gzip: files.get("/index.html").body.length });

const server = createServer((req, res) => {
  const file = files.get(req.url === "/" ? "/index.html" : req.url.split("?")[0]);
  if (!file) return res.writeHead(404).end();
  res.setHeader("Content-Type", file.type);
  if (file.zip) res.setHeader("Content-Encoding", "gzip");
  res.end(file.body);
});

async function sample(page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false, latency: 40, downloadThroughput: 1250000, uploadThroughput: 500000,
  });
  await session.send("Performance.enable");
  async function metrics() {
    const { metrics } = await session.send("Performance.getMetrics");
    return Object.fromEntries(metrics.map(x => [x.name, x.value * 1000]));
  }
  await page.addInitScript(() => {
    new PerformanceObserver(list => { window.lcp = list.getEntries().at(-1).startTime; })
      .observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("http://127.0.0.1:" + server.address().port + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const initial = await metrics();
  const result = await page.evaluate(() => {
    const resources = performance.getEntriesByType("resource");
    return {
      lcp: window.lcp,
      thumbs: resources.filter(x => x.name.includes("/posters/")).length,
      bytes: [...performance.getEntriesByType("navigation"), ...resources]
        .reduce((n, x) => n + x.encodedBodySize, 0),
      nodes: document.querySelectorAll("*").length,
    };
  });
  if (!result.lcp) throw new Error("No LCP sample");
  async function taskTime(run) {
    const start = await metrics();
    await run();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return (await metrics()).TaskDuration - start.TaskDuration;
  }
  const search = await taskTime(async () => {
    const input = page.getByRole("searchbox");
    for (const term of ["唐", "唐朝", "唐朝诡事录", "唐朝", "唐", ""]) await input.fill(term);
  });
  const filter = await taskTime(async () => {
    for (const label of ["严肃正剧", "史事演义", "全部"])
      await page.getByRole("button", { name: new RegExp("^" + label) }).first().click();
  });
  return { ...result, cpu: initial.TaskDuration, layout: initial.LayoutDuration, search, filter };
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  for (const width of [390, 1440]) {
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: width === 390 ? 2 : 1 });
      samples.push(await sample(page));
      await page.close();
    }
    console.log(width, Object.fromEntries(Object.keys(samples[0]).map(key =>
      [key, Math.round(samples.map(row => row[key]).sort((a, b) => a - b)[2])])));
  }
} finally {
  await browser.close();
  server.close();
}
