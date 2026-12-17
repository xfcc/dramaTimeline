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
    assert(!await page.locator("input, select, #unassigned").count(), "timeline controls");
    assert(!/待考|笑傲江湖/.test(await page.locator("main").innerText()), "unassigned entry");
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "overflow");
    for (const [era, id] of [
      ["threeKingdoms", "xinsanguo"], ["threeKingdoms", "sanguoyanyi"], ["fiveDynastiesTenKingdoms", "taipingnian"],
      ["qing", "bubujingxin"], ["qing", "dazhaimeng"], ["republicOfChina", "liangjian"],
    ]) assert(await page.locator(`#${era} [data-drama-id="${id}"]`).count() === 1, id);
    await page.locator('[data-drama-id="xinsanguo"]').click();
    const detail = await page.getByRole("dialog").innerText();
    assert(detail.includes("三国鼎立") && detail.includes("251年"), "main setting and full span");
    await page.keyboard.press("Escape");
    const button = label => page.getByRole("button", { name: new RegExp("^" + label + " ") });
    const serious = Number((await button("正剧").innerText()).split(" ").at(-1));
    const romance = Number((await button("演义").innerText()).split(" ").at(-1));
    assert(serious + romance === count, "category totals");
    await page.goto(home + "#q=missing&type=serious&drama=xiaoaojianghu");
    await page.waitForFunction(() => location.hash === "#type=serious");
    assert(!await page.getByRole("dialog").count() && await cards.count() === serious, "old link");
    await button("全部").click();
    assert(await cards.count() === count, "all");
    await page.locator("#tang").evaluate(el => el.scrollIntoView());
    for (const [label, size] of [["正剧", serious], ["演义", romance]]) {
      await button(label).click();
      await page.waitForFunction(() => Math.abs(document.getElementById("tang").getBoundingClientRect().top - 80) < 2,
        undefined, { timeout: 3000 });
      assert(await cards.count() === size && await button(label).getAttribute("aria-pressed") === "true", label);
    }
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
    assert(await cards.count() === romance && page.url().endsWith("#type=romance"), "restore category");
    results.push(width);
  }
  assert(!errors.length, errors.join(", "));
  return results;
};
