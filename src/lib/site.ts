import { GET as getEvents } from "@/app/events.json/route";
import { GET as getPeople } from "@/app/people.json/route";
import { getContent } from "./data";
import { indexEvents } from "./events";
import { indexPeople } from "./people";
import { publicPath, publishedRows } from "../../shared/urls.mjs";
import type { Drama, Dynasty } from "@/types";

type Row = { dynasty: Dynasty; dramas: Drama[] };
export type Kind = "drama" | "person" | "event" | "dynasty";
export type Route = { kind: Kind; id?: string };

async function buildSite() {
  const rows: Row[] = await getContent();
  const dramas = rows.flatMap(r => r.dramas);
  const eras = rows.map(r => r.dynasty);
  const characters: Parameters<typeof indexPeople>[0] = await (await getPeople()).json();
  const history: Parameters<typeof indexEvents>[0] = await (await getEvents()).json();
  const people = indexPeople(characters, dramas, eras);
  const events = indexEvents(history, dramas, eras);
  const periods: Row[] = publishedRows(rows, people.people, events.events);
  const routes = new Map<string, Route>();
  function add(kind: Kind, id?: string) {
    const path = publicPath(kind, id);
    if (routes.has(path)) throw Error("重复路径 " + path);
    routes.set(path, { kind, id });
  }
  for (const kind of ["drama", "person", "event", "dynasty"] as const) add(kind);
  for (const d of dramas) add("drama", d.id);
  for (const p of people.byPerson.keys()) add("person", p);
  for (const e of events.byEvent.keys()) add("event", e);
  for (const row of periods) add("dynasty", row.dynasty.id);

  // Only serialize the current article and its direct edges on detail routes.
  function seed(kind: Kind, id: string) {
    const cast = characters.links.filter(l => kind === "person" ? l.person_id === id : l.drama_id === id && kind === "drama");
    const links = history.links.filter(l => kind === "event" ? l.event_id === id : l.drama_id === id && kind === "drama");
    const profiles = characters.people.filter(p => cast.some(l => l.person_id === p.key));
    const records = history.events.filter(e => links.some(l => l.event_id === e.id));
    return {
      people: kind === "event" ? null : indexPeople({
        ...characters, people: profiles, links: cast, license: "",
      }, dramas, eras),
      events: kind === "person" ? null : indexEvents({
        ...history, events: records, links, license: "",
        sources: history.sources.filter(s => records.some(e => e.source_id === s.id)),
      }, dramas, eras),
    };
  }
  return { rows, dramas, people, events, periods, routes, seed };
}

let site: ReturnType<typeof buildSite> | undefined;
export function getSite() {
  return site ??= buildSite();
}
export type Site = Awaited<ReturnType<typeof buildSite>>;
