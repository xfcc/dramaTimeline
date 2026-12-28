import { readFile } from "node:fs/promises";
import profiles from "../../../data/people.json";
import links from "../../../data/drama-people.json";
import origin from "../../../data/people-source.json";

export const dynamic = "force-static";

export async function GET() {
  const license = await readFile("data/LICENSE-jiangshan.txt", "utf8");
  return Response.json({ people: profiles, links, origin, license });
}
