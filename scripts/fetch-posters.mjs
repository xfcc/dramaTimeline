#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import {
  POSTER_SIZES,
  isUsablePosterUrl,
  normalizeDoubanPosterUrl,
  normalizeTmdbPosterUrl,
} from "./poster-assets.mjs";

const TMDB_BASE = "https://www.themoviedb.org";
const DOUBAN_BASE = "https://www.douban.com";
const DOUBAN_IMAGE_REFERER = "https://movie.douban.com/";
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRAMAS_PATH = path.join(ROOT_DIR, "data", "dramas.json");
const POSTERS_DIR = path.join(ROOT_DIR, "public", "posters");
const SIZES = POSTER_SIZES;
const MIN_MATCH_SCORE = 35;

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    limit: Infinity,
    force: false,
    dryRun: false,
    delayMs: 1200,
    jitterMs: 400,
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--limit") {
      const val = Number(args[i + 1]);
      if (!Number.isSafeInteger(val) || val <= 0) {
        throw new Error("Invalid --limit value");
      }
      options.limit = val;
      i += 1;
    } else if (arg === "--force") {
      options.force = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--delay-ms") {
      const val = Number(args[i + 1]);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error("Invalid --delay-ms value");
      }
      options.delayMs = val;
      i += 1;
    } else if (arg === "--jitter-ms") {
      const val = Number(args[i + 1]);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error("Invalid --jitter-ms value");
      }
      options.jitterMs = val;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

async function readJson(filePath) {
  const content = await fs.readFile(filePath, "utf8");
  return JSON.parse(content);
}

async function writeJson(filePath, value) {
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function normalize(text) {
  return text
    .replace(/[·・:：,，!！?？'"“”‘’\s\-—_]/g, "")
    .toLowerCase();
}

function absoluteUrl(urlPath) {
  if (!urlPath) return null;
  if (
    urlPath.startsWith("/t/p/") ||
    urlPath.startsWith("//image.tmdb.org/") ||
    urlPath.startsWith("//media.themoviedb.org/") ||
    urlPath.startsWith("https://image.tmdb.org/t/p/") ||
    urlPath.startsWith("https://media.themoviedb.org/t/p/")
  ) {
    return normalizeTmdbPosterUrl(urlPath);
  }
  if (urlPath.startsWith("http://") || urlPath.startsWith("https://")) {
    return urlPath;
  }
  if (urlPath.startsWith("//")) {
    return `https:${urlPath}`;
  }
  if (urlPath.startsWith("/")) {
    return `${TMDB_BASE}${urlPath}`;
  }
  return `${TMDB_BASE}/${urlPath}`;
}

function scoreCandidate(drama, candidate) {
  const title = drama.title ?? "";
  const altTitle = candidate.original_name ?? "";
  const n1 = normalize(title);
  const n2 = normalize(candidate.name ?? "");
  const n3 = normalize(altTitle);
  if (!n1) return 0;
  let score = 0;

  if (n1 === n2 || n1 === n3) score += 100;
  if (n2 && (n2.includes(n1) || n1.includes(n2))) score += 30;
  if (n3 && (n3.includes(n1) || n1.includes(n3))) score += 20;
  if (!score) return 0;

  const year = Number(drama.release_year);
  const firstAir = candidate.first_air_date?.slice(0, 4);
  if (Number.isFinite(year) && firstAir) {
    const diff = Math.abs(Number(firstAir) - year);
    if (diff === 0) score += 25;
    else if (diff <= 1) score += 18;
    else if (diff <= 3) score += 8;
  }

  if (candidate.posterPath) score += 10;
  return score;
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractYear(text) {
  const matches = [...text.matchAll(/(?:^|[^0-9])(\d{4})(?:[^0-9]|$)/g)];
  return matches.at(-1)?.[1] ?? null;
}

function parseSearchCandidates(html) {
  const candidates = [];
  const rowRegex = /<a[^>]*class="[^"]*result[^"]*"[^>]*href="(\/tv\/\d+[^"]*)"[^>]*>[\s\S]*?<\/a>/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const block = rowMatch[0];
    const urlPath = rowMatch[1];
    const titleMatch = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    const imageAltMatch = block.match(/<img[^>]*alt="([^"]+)"/);
    const dateMatch = block.match(
      /<span[^>]*class="[^"]*release_date[^"]*"[^>]*>([\s\S]*?)<\/span>/,
    );
    const posterMatch = block.match(
      /<img[^>]*class="[^"]*poster[^"]*"[^>]*src="([^"]+)"/,
    );

    const title = decodeHtmlEntities(
      (
        (titleMatch?.[1] ?? "").replace(/<[^>]+>/g, "").trim() ||
        (imageAltMatch?.[1] ?? "").trim()
      ).trim(),
    );
    const dateText = (dateMatch?.[1] ?? "").replace(/<[^>]+>/g, "").trim();
    const firstAirYear = extractYear(dateText);

    candidates.push({
      name: title,
      original_name: title,
      first_air_date: firstAirYear
        ? `${firstAirYear}-01-01`
        : null,
      posterPath: posterMatch?.[1] ? absoluteUrl(posterMatch[1]) : null,
      detailUrl: absoluteUrl(urlPath),
    });
  }
  return candidates;
}

function parseDoubanSearchCandidates(html) {
  const candidates = [];
  const resultRegex =
    /<div class="result">([\s\S]*?)(?=<div class="result">|<div class="back-to-top">)/g;
  let resultMatch;

  while ((resultMatch = resultRegex.exec(html)) !== null) {
    const block = resultMatch[1];
    const imageMatch = block.match(/<img[^>]*src="([^"]+)"/);
    const titleAttrMatch = block.match(
      /<a[^>]*title="([^"]+)"[^>]*>\s*<img/i,
    );
    const titleLinkMatch = block.match(/<h3>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/);
    const castMatch = block.match(
      /<span[^>]*class="subject-cast"[^>]*>([\s\S]*?)<\/span>/,
    );

    const title = decodeHtmlEntities(
      (
        titleAttrMatch?.[1] ??
        titleLinkMatch?.[1]?.replace(/<[^>]+>/g, "") ??
        ""
      ).trim(),
    );
    if (!title) continue;

    const castText = decodeHtmlEntities(
      (castMatch?.[1] ?? "").replace(/<[^>]+>/g, " ").trim(),
    );
    const year = extractYear(castText);

    const rawPosterUrl = imageMatch?.[1] ?? null;

    candidates.push({
      name: title,
      original_name: title,
      first_air_date: year ? `${year}-01-01` : null,
      posterPath:
        rawPosterUrl && isUsablePosterUrl(rawPosterUrl)
          ? normalizeDoubanPosterUrl(rawPosterUrl)
          : null,
      detailUrl: null,
      source: "douban",
    });
  }

  return candidates;
}

async function extractPosterFromDetail(detailUrl) {
  const res = await fetch(detailUrl, {
    headers: {
      "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      "user-agent": USER_AGENT,
    },
  });
  if (!res.ok) {
    return null;
  }
  const html = await res.text();
  const ogImage = html.match(
    /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i,
  )?.[1];
  if (ogImage) return absoluteUrl(ogImage);

  const posterImg = html.match(
    /<img[^>]*class="[^"]*poster[^"]*"[^>]*src="([^"]+)"/i,
  )?.[1];
  return posterImg ? absoluteUrl(posterImg) : null;
}

async function searchTmdbTv(drama) {
  const query = new URLSearchParams({ query: drama.title });
  const url = `${TMDB_BASE}/search/tv?${query.toString()}`;
  const res = await fetch(url, {
    headers: {
      "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      "user-agent": USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`TMDB web search failed (${res.status}) for ${drama.title}`);
  }

  const html = await res.text();
  const results = parseSearchCandidates(html);
  if (!results.length) return null;

  const sorted = results
    .map((item) => ({ item, score: scoreCandidate(drama, item) }))
    .filter(({ score }) => score >= MIN_MATCH_SCORE)
    .sort((a, b) => b.score - a.score);

  const best = sorted[0]?.item ?? null;
  if (!best) return null;
  if (best.posterPath) return best;
  const posterPath = await extractPosterFromDetail(best.detailUrl);
  return posterPath
    ? { ...best, posterPath }
    : sorted.find(({ item }) => item.posterPath)?.item ?? null;
}

async function searchDoubanMovie(drama) {
  const query = new URLSearchParams({ cat: "1002", q: drama.title });
  const url = `${DOUBAN_BASE}/search?${query.toString()}`;
  const res = await fetch(url, {
    headers: {
      "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      "user-agent": USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`Douban search failed (${res.status}) for ${drama.title}`);
  }

  const html = await res.text();
  const results = parseDoubanSearchCandidates(html);
  if (!results.length) return null;

  const sorted = results
    .filter((item) => item.posterPath)
    .map((item) => ({ item, score: scoreCandidate(drama, item) }))
    .sort((a, b) => b.score - a.score);

  return sorted[0]?.item ?? null;
}

export async function searchPosterCandidate(drama) {
  try {
    const doubanMatch = await searchDoubanMovie(drama);
    if (doubanMatch && scoreCandidate(drama, doubanMatch) >= MIN_MATCH_SCORE) {
      return doubanMatch;
    }
  } catch (err) {
    console.error(`fallback(tmdb): ${drama.title} (${err.message})`);
  }

  const tmdbMatch = await searchTmdbTv(drama);
  if (tmdbMatch) {
    tmdbMatch.source = "tmdb";
  }
  return tmdbMatch;
}

function centerCropToPoster(imageMeta) {
  const targetRatio = 2 / 3;
  const srcWidth = imageMeta.width ?? 0;
  const srcHeight = imageMeta.height ?? 0;
  if (!srcWidth || !srcHeight) {
    throw new Error("Cannot read source image size");
  }

  const srcRatio = srcWidth / srcHeight;
  if (srcRatio > targetRatio) {
    const width = Math.round(srcHeight * targetRatio);
    return {
      left: Math.max(0, Math.floor((srcWidth - width) / 2)),
      top: 0,
      width,
      height: srcHeight,
    };
  }

  const height = Math.round(srcWidth / targetRatio);
  return {
    left: 0,
    top: Math.max(0, Math.floor((srcHeight - height) / 2)),
    width: srcWidth,
    height,
  };
}

async function ensurePosterDirs() {
  await fs.mkdir(path.join(POSTERS_DIR, "original"), { recursive: true });
  for (const size of SIZES) {
    await fs.mkdir(path.join(POSTERS_DIR, size.name), { recursive: true });
  }
}

async function savePosterVariants(dramaId, imageBuffer) {
  const image = sharp(imageBuffer);
  const meta = await image.metadata();
  const crop = centerCropToPoster(meta);
  const cropped = image.extract(crop);

  await cropped
    .clone()
    .webp({ quality: 95 })
    .toFile(path.join(POSTERS_DIR, "original", `${dramaId}.webp`));

  for (const size of SIZES) {
    await cropped
      .clone()
      .resize(size.width, size.height, { fit: "cover" })
      .webp({ quality: size.quality })
      .toFile(path.join(POSTERS_DIR, size.name, `${dramaId}.webp`));
  }
}

async function fetchPosterBuffer(posterPathOrUrl) {
  const imageUrl = normalizeTmdbPosterUrl(posterPathOrUrl);
  const headers = {
    "user-agent": USER_AGENT,
  };
  if (imageUrl.includes("doubanio.com")) {
    headers.referer = DOUBAN_IMAGE_REFERER;
  }

  const res = await fetch(imageUrl, { headers });
  if (!res.ok) {
    throw new Error(`Failed to download poster (${res.status})`);
  }
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pauseBetweenRequests(options) {
  const jitter = options.jitterMs
    ? Math.floor(Math.random() * (options.jitterMs + 1))
    : 0;
  const waitMs = options.delayMs + jitter;
  if (waitMs > 0) {
    await sleep(waitMs);
  }
}

async function main() {
  const options = parseArgs();
  const dramas = await readJson(DRAMAS_PATH);

  const targets = dramas.filter((d) => options.force || !d.poster_url);
  const picked = targets.slice(0, options.limit);
  if (picked.length && !options.dryRun) await ensurePosterDirs();

  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const [index, drama] of picked.entries()) {
    try {
      const match = await searchPosterCandidate(drama);
      if (!match?.posterPath) {
        skipped += 1;
        console.log(`skip(no poster): ${drama.title}`);
        continue;
      }

      const score = scoreCandidate(drama, match);
      if (score < MIN_MATCH_SCORE) {
        skipped += 1;
        console.log(`skip(low score ${score.toFixed(1)}): ${drama.title}`);
        continue;
      }

      if (options.dryRun) {
        console.log(
          `dry-run: ${drama.title} <- ${match.name} (${match.first_air_date ?? "n/a"})`,
        );
        continue;
      }

      const buffer = await fetchPosterBuffer(match.posterPath);
      await savePosterVariants(drama.id, buffer);
      drama.poster_url = `/posters/medium/${drama.id}.webp`;
      updated += 1;
      console.log(
        `updated: ${drama.title} <- ${match.name} (${match.source ?? "unknown"})`,
      );
    } catch (err) {
      failed += 1;
      console.error(`failed: ${drama.title} (${err.message})`);
    } finally {
      if (index < picked.length - 1) await pauseBetweenRequests(options);
    }
  }

  if (!options.dryRun && updated > 0) {
    await writeJson(DRAMAS_PATH, dramas);
  }

  console.log(
    `done. selected=${picked.length}, updated=${updated}, skipped=${skipped}, failed=${failed}, dryRun=${options.dryRun}`,
  );
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
