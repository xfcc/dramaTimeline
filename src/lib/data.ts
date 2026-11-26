import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import type { Drama, Dynasty } from "@/types";
import { validateContent } from "../../shared/content.mjs";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJsonFile(filename: string): Promise<unknown> {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await readFile(filePath, "utf-8");
  try {
    return JSON.parse(raw);
  } catch (cause) {
    throw new Error(`${filename}：JSON 语法错误`, { cause });
  }
}

export async function getContent() {
  const [dynasties, dramas] = await Promise.all([
    readJsonFile("dynasties.json"),
    readJsonFile("dramas.json"),
  ]);
  const error = validateContent(dynasties, dramas);
  if (error) throw new Error(error);
  const thumbs = new Set(
    await readdir(path.join(process.cwd(), "public/posters/thumb")).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    }),
  );
  return {
    dynasties: dynasties as Dynasty[],
    dramas: (dramas as Drama[]).map((drama) => {
      const filename = /^\/posters\/medium\/([^/]+\.webp)$/.exec(drama.poster_url ?? "")?.[1];
      return {
        ...drama,
        thumbnail_url: filename && thumbs.has(filename) ? `/posters/thumb/${filename}` : undefined,
      };
    }),
  };
}
