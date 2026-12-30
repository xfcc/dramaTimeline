import { readFile } from "node:fs/promises";
import events from "../../../data/events.json";
import { publishedLinks } from "@/lib/data";
import allLinks from "../../../data/drama-events.json";
import sources from "../../../data/jiangshan-milestones.json";
import origin from "../../../data/jiangshan-source.json";

export const dynamic = "force-static";

export async function GET() {
  const license = await readFile("../data/LICENSE-jiangshan.txt", "utf8");
  const links = await publishedLinks(allLinks);
  const linked = new Set(links.map(link => link.event_id));
  const published = events.filter(event => linked.has(event.id));
  const referenced = new Set(published.map(event => event.source_id));
  return Response.json({
    events: published,
    links,
    sources: sources.filter(source => referenced.has(source.id)),
    origin,
    license,
  });
}
