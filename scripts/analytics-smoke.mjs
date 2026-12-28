// Run against a local production export. Inspect the Next SDK queue without
// sending any test traffic to Vercel. Requires Playwright locally or in NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] ?? "http://127.0.0.1:4193";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route("**/_vercel/insights/script.js", route =>
    route.fulfill({ contentType: "application/javascript", body: "" }));
  const drama = "/dramas/sanguoyanyi/";
  const person = "/people/zhugeliang/";
  const event = "/events/masu-shijieting/";
  const click = selector => () => page.locator(selector).first().click();
  let expected = [];
  let views = 0;

  async function check(path, action) {
    await action();
    if (path) {
      expected.push(path);
      views++;
      await page.waitForFunction(n =>
        window.vaq?.filter(([type]) => type === "pageview").length >= n, expected.length, { timeout: 4000 });
    }
    // Include late duplicates after rendering, hydration and history updates.
    await page.waitForTimeout(300);
    const actual = await page.evaluate(() => window.vaq.filter(([type]) => type === "pageview")
      .map(([, data]) => data.path));
    assert.deepEqual(actual, expected, page.url());
  }

  async function visit(url, path = url) {
    expected = [];
    await check(path, () => page.goto(base + url, { waitUntil: "networkidle" }));
  }

  await visit("/");
  await check(drama, click('[data-drama-id="sanguoyanyi"]'));
  await check(null, click('[aria-controls="drama-people"]'));
  await check(person, click(`dialog a[href="${person}"]`));
  await check(null, click("dialog summary"));
  await check(drama, () => page.goBack());
  await check(null, click('[aria-controls="drama-events"]'));
  await check(event, click(`dialog a[href="${event}"]`));
  await check(drama, () => page.goBack());
  await check(event, () => page.goForward());
  await check("/", click('[aria-label="关闭"]'));
  await check("/people/", click('nav a[href="/people/"]'));
  await check(null, () => page.getByRole("searchbox").fill("孔明"));
  await check(person, click("[data-person-id=zhugeliang]"));
  await check("/people/", () => page.keyboard.press("Escape"));
  await check("/events/", click('nav a[href="/events/"]'));
  await check(event, click("[data-event-id=js-sanguo-228-2]"));
  await check(drama, click(`dialog a[href="${drama}"]`));
  await check(event, click("dialog .modal-bar button"));
  await check("/events/", () => page.keyboard.press("Escape"));
  for (const path of [drama, person, event]) await visit(path);
  expected = [];
  await check(event, () => page.reload({ waitUntil: "networkidle" }));
  await visit("/#view=people&person=zhugeliang", person);
  await visit("/#drama=sanguoyanyi", drama);
  await visit("/#view=events&event=js-sanguo-228-2", event);
  console.log(views, "pageviews verified");
} finally {
  await browser.close();
}
