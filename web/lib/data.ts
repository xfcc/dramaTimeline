import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Drama } from "@/types";
import { buildIndex } from "@/lib/catalog.mjs";
import { validateContent } from "@/lib/content.mjs";

const DATA_DIR = path.join(process.cwd(), "..", "data");

async function readJsonFile(filename: string): Promise<unknown> {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await readFile(filePath, "utf-8");
  try {
    return JSON.parse(raw);
  } catch (cause) {
    throw new Error(`${filename}：JSON 语法错误`, { cause });
  }
}

async function loadContent() {
  const [dynasties, dramas] = await Promise.all([
    readJsonFile("dynasties.json"),
    readJsonFile("dramas.json"),
  ]);
  const error = validateContent(dynasties, dramas);
  if (error) throw new Error(error);
  return buildIndex(dynasties, dramas);
}

let content: ReturnType<typeof loadContent> | undefined;
export function getContent() {
  return content ??= loadContent();
}

export async function publishedLinks<T extends { drama_id: string }>(links: T[]) {
  const rows: { dramas: Drama[] }[] = await getContent();
  const ids = new Set(rows.flatMap(row => row.dramas.map(d => d.id)));
  return links.filter(link => ids.has(link.drama_id));
}
