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
    const count = () => page.locator("[data-drama-id]:visible").count();
    const serious = await page.locator("[data-drama-id].serious").count();
    const romance = await page.locator("[data-drama-id].romance").count();
    assert(serious && romance && await count() === serious + romance, "full catalog");
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "overflow");
    await page.getByRole("combobox").selectOption("tang");
    for (const [name, size] of [["严肃正剧",serious],["史事演义",romance]]) {
      await page.getByRole("button", {name: new RegExp(name)}).click();
      await page.waitForFunction(() => Math.abs(document.getElementById("tang").getBoundingClientRect().top - 128) < 2,
        undefined, {timeout:2500});
      assert(await count() === size, name);
    }
    await page.getByRole("searchbox").fill("唐朝诡事录");
    await page.locator('[data-drama-id="tangchaoguishiluzhixixing"]').waitFor();
    assert(await count() === await page.locator("[data-drama-id].romance")
      .filter({ hasText: "唐朝诡事录" }).count(), "search within category");
    await page.getByRole("searchbox").fill("没有这样的剧集");
    assert(await count() === 0, "empty search");
    await page.getByRole("searchbox").fill("唐朝诡事录");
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
