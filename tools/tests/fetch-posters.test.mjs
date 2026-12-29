import assert from "node:assert/strict";
import test from "node:test";
import { searchPosterCandidate } from "../posters/fetch-posters.mjs";

test("falls back to a TMDB detail image when Douban returns a weak match", async (t) => {
  const drama = { title: "目标剧集", release_year: 2020 };
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.startsWith("https://www.douban.com/search")) {
      return new Response('<div class="result"><h3><a>另一部剧</a></h3><img src="https://img1.doubanio.com/view/photo/m/public/wrong.jpg"></div><div class="back-to-top">');
    }
    if (url.startsWith("https://www.themoviedb.org/search/tv")) {
      return new Response('<a class="result" href="/tv/123"><h2>目标剧集</h2><span class="release_date">2020</span></a>');
    }
    assert.equal(url, "https://www.themoviedb.org/tv/123");
    return new Response('<meta property="og:image" content="https://image.tmdb.org/t/p/w500/right.jpg">');
  });
  const match = await searchPosterCandidate(drama);
  assert.equal(match?.posterPath, "https://image.tmdb.org/t/p/original/right.jpg");
});

test("rejects a substring and a different remake even with a poster", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(url.includes("douban.com")
    ? '<div class="result"><h3><a>少年包青天</a></h3><img src="https://img1.doubanio.com/a.jpg"></div><div class="result"><h3><a>包青天</a></h3><span class="subject-cast">2000</span><img src="https://img1.doubanio.com/b.jpg"></div><div class="back-to-top">'
    : ""));
  assert.equal(await searchPosterCandidate({ title: "包青天", release_year: 1993 }), null);
});

test("reviewed poster uses the preview URL offline and only generates live sizes plus archive", async t => {
  const fs = await import("node:fs/promises");
  const { execFileSync } = await import("node:child_process");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const dir = await fs.mkdtemp(join(tmpdir(), "drama-posters-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  for (const name of ["tools/posters","data","web/lib"]) await fs.mkdir(join(dir, name), {recursive:true});
  for (const name of ["tools/posters/fetch-posters.mjs","tools/posters/poster-assets.mjs","web/lib/content.mjs","tools/posters/atomic.mjs","data/dynasties.json"])
    await fs.copyFile(new URL("../../" + name, import.meta.url), join(dir, name));
  await fs.symlink(new URL("../../node_modules", import.meta.url), join(dir,"node_modules"), "junction");
  const [drama] = JSON.parse(await fs.readFile(new URL("../../data/dramas.json", import.meta.url)));
  drama.poster_url = null;
  const file = join(dir, "data/dramas.json");
  await fs.writeFile(file, JSON.stringify([drama]));
  await fs.copyFile(new URL("../../web/public/posters/thumb/" + drama.id + ".webp", import.meta.url), join(dir,"fixture.webp"));
  await fs.writeFile(join(dir,"mock.mjs"), `
    import fs from "node:fs";
    globalThis.fetch = async url => {
      if (url.startsWith("https://www.douban.com/search"))
        return new Response('<div class="result"><h3><a>${drama.title}</a></h3><img src="https://img1.doubanio.com/test.jpg"></div><div class="back-to-top">');
      if (url === "https://img1.doubanio.com/test.jpg") return new Response(fs.readFileSync("fixture.webp"));
      throw new Error("Unexpected request " + url);
    };
  `);
  const run = (...args) => execFileSync(process.execPath, ["--import","./mock.mjs","tools/posters/fetch-posters.mjs", ...args], {cwd:dir});
  assert.match(run().toString(), /updated=0, skipped=1/);
  run("--dry-run");
  assert.equal(JSON.parse(await fs.readFile(file))[0].poster_url,null);
  run("--reviewed");
  assert.equal(JSON.parse(await fs.readFile(file))[0].poster_source,"https://img1.doubanio.com/test.jpg");
  assert.deepEqual((await fs.readdir(join(dir,"web/public/posters"))).sort(),["medium","original","thumb"]);

  const variant = size => join(dir, "web/public/posters", size, drama.id + ".webp");
  const snapshot = await Promise.all([file, variant("original"), variant("medium")].map(f => fs.readFile(f)));
  await fs.unlink(variant("thumb"));
  await fs.writeFile(join(dir, "mock.mjs"), 'globalThis.fetch = () => { throw Error("unexpected network request"); };');
  run("--repair");
  const { default: sharp } = await import("sharp");
  assert.equal((await sharp(variant("thumb")).metadata()).width, 240);
  assert.deepEqual(await Promise.all([file, variant("original"), variant("medium")].map(f => fs.readFile(f))), snapshot);
  assert.match(run("--repair").toString(), /selected=0/);
});
