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
    const khan = page.locator('#southernSong [data-drama-id="chengjisihan"]');
    assert((await khan.innerText()).includes("大蒙古国"), "concurrent polity");
    await khan.click();
    const khanDetail = await page.getByRole("dialog").innerText();
    assert(["南宋", "大蒙古国", "1227年"].every(value => khanDetail.includes(value)), "period and polity");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden",timeout:2500});
    await page.locator('[data-drama-id="xinsanguo"]').click();
    const detail = await page.getByRole("dialog").innerText();
    assert(detail.includes("三国鼎立") && detail.includes("251年"), "main setting and full span");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden",timeout:2500});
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
    await page.getByRole("dialog").waitFor({state:"hidden",timeout:2500});
    assert(await card.evaluate(el => el === document.activeElement), "focus");
    await card.click();
    await page.reload();
    await dialog.waitFor({timeout:2500});
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden",timeout:2500});
    assert(await cards.count() === romance && page.url().endsWith("#type=romance"), "restore category");
    const mode = name => page.getByRole("button",{name,exact:true});
    await mode("历史事件").click();
    const search = page.getByRole("searchbox");
    await search.waitFor({timeout:3000});
    const events = page.locator("[data-event-id]");
    assert(await events.count() === 184, "linked events");
    await search.fill("208");
    assert((await events.allTextContents()).every(t=>t.includes("208年")) && await events.count() > 0,"year");
    await search.fill("马谡失街亭");
    await page.getByRole("combobox").selectOption("threeKingdoms");
    await events.click();
    const related = dialog.locator("button").filter({hasText:"三国演义"});
    await related.waitFor({timeout:3000});
    const text = await dialog.innerText();
    assert(text.includes("第70、71集") && text.indexOf("虎啸龙吟") < text.indexOf("风起陇西"),"episode and role order");
    await related.click();
    const timeline = dialog.locator("#drama-events button");
    assert(await timeline.count()===5,"folded");
    await dialog.locator("[aria-expanded=false]").click();
    assert(await timeline.count()===33,"expanded");
    const row = timeline.filter({hasText:"马谡失街亭"});
    await row.scrollIntoViewIfNeeded();
    const top = await row.evaluate(el=>el.getBoundingClientRect().top);
    await row.click();
    await related.waitFor({timeout:2500});
    assert(await dialog.evaluate(el=>el.firstElementChild.scrollTop===0),"new detail starts at top");
    await page.goBack();
    await row.waitFor({timeout:2500});
    assert(Math.abs(await row.evaluate(el=>el.getBoundingClientRect().top)-top)<3,"scroll restoration");
    await dialog.getByText("‹ 返回").click();
    await related.waitFor({timeout:2500});
    await related.click();
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden",timeout:2500});
    assert(await search.inputValue()==="马谡失街亭" && await events.count()===1,"return to filter");
    await page.getByRole("combobox").selectOption("");
    await search.fill("");
    await button("全部历史事件").click();
    assert(await events.count()===862,"complete catalog");
    await search.fill("三家分晋");
    await events.click();
    assert((await dialog.innerText()).includes("暂无") || (await dialog.innerText()).includes("暂未"),"unlinked");
    await page.reload();
    await dialog.getByText("三家分晋",{exact:true}).waitFor({timeout:3000});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector("dialog").scrollWidth<=innerWidth),"events overflow");
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden",timeout:2500});
    assert(await events.count()===1 && await search.inputValue()==="三家分晋","shared event reload");
    results.push(width);
  }
  assert(!errors.length, errors.join(", "));
  return results;
};
