// Pass this expression to playwright-cli run-code on the exported home page.
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
async (page) => {
  const assert = (ok, label) => { if (!ok) throw new Error(label); };
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const home = page.url().split("#")[0];
  const results = [];
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({width, height: 844});
    await page.goto(home);
    await page.reload();
    await page.waitForLoadState("networkidle");
    const cards = page.locator("[data-drama-id]");
    const count = await cards.count();
    assert(count > 0 && await page.locator("[data-drama-id]:visible").count() === count, "full timeline");
    assert(!await page.locator("input, select, [aria-pressed], #unassigned").count(), "timeline controls");
    assert(!/待考|笑傲江湖/.test(await page.locator("main").innerText()), "unassigned entry");
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "overflow");
    await page.goto(home + "#q=missing&type=serious&drama=xiaoaojianghu");
    await page.waitForFunction(() => !location.hash);
    assert(!await page.getByRole("dialog").count() && await cards.count() === count, "old link");
    const card = page.locator('[data-drama-id="tangchaoguishilu"]');
    await card.click();
    const dialog = page.getByRole("dialog");
    assert((await dialog.innerText()).includes("711年"), "first season date");
    await page.keyboard.press("Escape");
    assert(await card.evaluate(el => el === document.activeElement), "focus");
    await card.click();
    await page.reload();
    await dialog.waitFor({timeout:2500});
    await page.keyboard.press("Escape");
    results.push(width);
  }
  assert(!errors.length, errors.join(", "));
  return results;
};
