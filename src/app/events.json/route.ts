import { readFile } from "node:fs/promises";
import events from "../../../data/events.json";
import links from "../../../data/drama-events.json";
import sources from "../../../data/jiangshan-milestones.json";
import origin from "../../../data/jiangshan-source.json";

export const dynamic = "force-static";

export async function GET() {
  const license = await readFile("data/LICENSE-jiangshan.txt", "utf8");
  return Response.json({ events, links, sources, origin, license });
}
