import { readFile } from "node:fs/promises";
import path from "node:path";

import { buildIndex } from "../../shared/timeline.mjs";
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
  return buildIndex(dynasties, dramas);
}
