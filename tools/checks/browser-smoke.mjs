// Pass this expression to playwright-cli run-code on the exported home page.
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
async (page) => {
  const assert = (ok, label) => { if (!ok) throw new Error(label); };
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const home = page.url().split("#")[0];
  const eventCount = (await (await page.request.get(home + "events.json")).json()).events.length;
  const peopleCount = (await (await page.request.get(home + "people.json")).json()).people.length;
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
    const checkModal = async () => {
      const path = new URL(page.url()).pathname;
      assert(/^\/(dramas|people|events)\/[a-z0-9-]+\/$/.test(path), "detail permalink");
      const canonical = await page.locator('head link[rel="canonical"]').getAttribute("href");
      assert(new URL(canonical).pathname === path, "single matching canonical");
      const centered = await page.getByRole("dialog").evaluate(el => {
        const box = el.getBoundingClientRect();
        const panel = el.firstElementChild;
        return el.matches(":modal") && Math.abs(box.left - (innerWidth - box.right)) < 2 &&
          Math.abs(box.top - (innerHeight - box.bottom)) < 2 && box.top > 0 && box.left > 0 &&
          panel.scrollWidth <= panel.clientWidth;
      });
      assert(centered, "centered modal without horizontal overflow");
    };
    await checkModal();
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
    await page.waitForLoadState("networkidle");
    await dialog.waitFor({timeout:2500});
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({state:"hidden",timeout:2500});
    await page.waitForFunction(n => document.querySelectorAll("[data-drama-id]").length === n, romance);
    assert(await cards.count() === romance && page.url().endsWith("#type=romance"), "restore category");
    const mode = name => page.getByRole(["历史事件","历史人物","朝代时间轴"].includes(name) ? "link" : "button",{name,exact:true});
    await mode("历史事件").click();
    const search = page.getByRole("searchbox");
    await search.waitFor({timeout:3000});
    const events = page.locator("[data-event-id]");
    assert(await events.count() === eventCount, "linked events");
    await search.fill("208");
    assert((await events.allTextContents()).every(t=>t.includes("208年")) && await events.count() > 0,"year");
    await search.fill("马谡失街亭");
    await page.getByRole("combobox").selectOption("threeKingdoms");
    await events.click();
    const related = dialog.locator("a").filter({hasText:"三国演义"});
    await related.waitFor({timeout:3000});
    await checkModal();
    const text = await dialog.innerText();
    assert(text.includes("第70、71集") && text.indexOf("虎啸龙吟") < text.indexOf("风起陇西"),"episode and role order");
    await related.click();
    const timeline = dialog.locator("#drama-events a");
    assert(await timeline.count()===5,"folded");
    await dialog.locator('[aria-controls="drama-events"]').click();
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
    assert(!await button("全部历史事件").count(), "no event scope switch");
    await search.fill("三家分晋");
    assert(!await events.count(), "unlinked event excluded");
    await mode("清除搜索和时期").click();
    await search.fill("马谡失街亭");
    await events.click();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await dialog.getByText("马谡失街亭",{exact:true}).waitFor({timeout:3000});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector("dialog").scrollWidth<=innerWidth),"events overflow");
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden",timeout:2500});
    await page.waitForFunction(() => document.querySelectorAll("[data-event-id]").length === 1);
    assert(await events.count()===1 && await search.inputValue()==="马谡失街亭","shared event reload");
    await page.goto(home+"#view=events&scope=all&event=js-zhanguo-b403-1");
    await page.waitForFunction(expected=>location.pathname==="/events/" && !document.querySelector("dialog") && document.querySelectorAll("[data-event-id]").length===expected,eventCount,{timeout:3500});
    await mode("历史人物").click();
    const people = page.locator("[data-person-id]");
    await people.first().waitFor({timeout:3000});
    assert(await people.count() === peopleCount, "linked people");
    assert((await people.first().innerText()).includes("生年不详"), "unknown year");
    await search.fill("天可汗");
    assert(await people.count() === 1 && (await people.innerText()).includes("李世民"), "title");
    await people.click();
    assert((await dialog.innerText()).includes("相关剧集 · 14"), "Tang dramas");
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden"});
    await search.fill("孔明");
    await page.getByRole("combobox").selectOption("threeKingdoms");
    await people.click();
    const title = dialog.locator("h1");
    assert(await title.innerText() === "诸葛亮", "alias");
    await checkModal();
    const details = await dialog.innerText();
    assert(details.includes("相关剧集 · 5") && details.indexOf("虎啸龙吟") < details.indexOf("风起陇西"), "roles");
    await dialog.locator("summary").click();
    await related.click();
    const chips = dialog.locator("#drama-people a");
    assert(await chips.count() === 6, "six previews");
    await dialog.locator('[aria-controls="drama-people"]').click();
    assert(await chips.count() === 21 && await timeline.count() === 5, "independent sections");
    const last = chips.last();
    await last.scrollIntoViewIfNeeded();
    const chipTop = await last.evaluate(el=>el.getBoundingClientRect().top);
    await last.click();
    await page.goBack();
    await last.waitFor({timeout:3000});
    assert(await chips.count() === 21 && await timeline.count() === 5, "expansion restored");
    assert(Math.abs(await last.evaluate(el=>el.getBoundingClientRect().top)-chipTop)<3, "chip position");
    await dialog.getByText("‹ 返回").click();
    await dialog.locator("details[open]").waitFor({timeout:3000});
    assert(page.url().endsWith("/people/zhugeliang/"), "share person");
    await page.reload();
    await page.waitForLoadState("networkidle");
    await related.waitFor({timeout:3000});
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector("dialog").scrollWidth<=innerWidth),"people overflow");
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden"});
    await page.waitForFunction(() => document.querySelectorAll("[data-person-id]").length === 1);
    assert(await search.inputValue()==="孔明" && await people.count()===1,"shared person reload");
    await page.getByRole("combobox").selectOption("");
    await search.fill("李白");
    assert(!await people.count() && !await button("全部历史人物").count(),"unlinked person excluded");
    await mode("清除搜索和时期").click();
    assert(await people.count()===peopleCount,"linked people restored");
    await page.goto(home+"#view=people&scope=all&person=libai");
    await page.waitForFunction(expected=>location.pathname==="/people/" && !document.querySelector("dialog") && document.querySelectorAll("[data-person-id]").length===expected,peopleCount,{timeout:3500});
    await mode("朝代时间轴").click();
    await page.locator('[data-drama-id="liangjian"]').click();
    await dialog.locator("h1").waitFor();
    assert(await dialog.locator("#drama-people").count()===0, "hide empty section");
    await mode("关闭").click();
    await dialog.waitFor({state:"hidden"});
    results.push(width);
  }
  for (const [hash, path] of [
    ["drama=sanguoyanyi", "/dramas/sanguoyanyi/"],
    ["view=people&person=zhugeliang", "/people/zhugeliang/"],
    ["view=events&event=js-sanguo-228-2", "/events/masu-shijieting/"],
  ]) {
    await page.goto(home + "#" + hash);
    await page.waitForSelector("dialog:modal h1");
    const canonical = await page.locator('head link[rel="canonical"]').getAttribute("href");
    assert(page.url().endsWith(path) && new URL(canonical).pathname === path, "legacy " + hash);
  }
  assert(!errors.length, errors.join(", "));
  return results;
};
