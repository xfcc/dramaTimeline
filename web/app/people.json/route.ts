import { readFile } from "node:fs/promises";
import profiles from "../../../data/people.json";
import { publishedLinks } from "@/lib/data";
import allLinks from "../../../data/drama-people.json";
import origin from "../../../data/people-source.json";

export const dynamic = "force-static";

export async function GET() {
  const license = await readFile("../data/LICENSE-jiangshan.txt", "utf8");
  const links = await publishedLinks(allLinks);
  const linked = new Set(links.map(link => link.person_id));
  const people = profiles.filter(person => linked.has(person.key));
  return Response.json({ people, links, origin, license });
}
