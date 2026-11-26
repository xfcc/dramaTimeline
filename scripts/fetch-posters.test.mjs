import assert from "node:assert/strict";
import test from "node:test";
import { searchPosterCandidate } from "./fetch-posters.mjs";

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
