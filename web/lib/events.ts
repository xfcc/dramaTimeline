import type { Drama, Dynasty } from "@/types";

export type HistoricEvent = {
  id: string;
  year: number;
  title: string;
  dynasty_id: string;
  source_id: string;
};
type Link = {
  drama_id: string;
  event_id: string;
  episodes: number[];
  role: string;
  description: string;
  source: string;
  additional_sources?: string[];
  note?: string;
};
type Catalog = {
  events: HistoricEvent[];
  links: Link[];
  sources: { id: string; line: number; headline: string; site: string; year: number }[];
  origin: { name: string; url: string; changes: string; copyright: string; license: string };
  license: string;
};

const roles = ["核心事件", "重要情节", "历史背景"];
export const eventYear = (year: number) => (year < 0 ? "前" + -year : year) + "年";
export const episodes = (link: Link) => (link.episodes.length ? "第" + link.episodes.join("、") + "集" : "");

export function indexEvents(data: Catalog, dramas: Drama[], periods: Dynasty[]) {
  const dramaById = new Map(dramas.map((d) => [d.id, d]));
  const eras = new Map(periods.map((d) => [d.id, d]));
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = [...data.events].sort((a, b) => a.year - b.year);
  const byId = new Map(events.map((e) => [e.id, e]));
  const byDrama = new Map<string, { event: HistoricEvent; link: Link }[]>();
  const byEvent = new Map<string, { drama: Drama; link: Link }[]>();
  for (const link of data.links) {
    const drama = dramaById.get(link.drama_id);
    const event = byId.get(link.event_id);
    if (!event || !drama) continue;
    if (!byDrama.has(drama.id)) byDrama.set(drama.id, []);
    if (!byEvent.has(event.id)) byEvent.set(event.id, []);
    byDrama.get(drama.id)!.push({ event, link });
    byEvent.get(event.id)!.push({ drama, link });
  }
  for (const list of byDrama.values()) list.sort((a, b) => a.event.year - b.event.year);
  for (const list of byEvent.values())
    list.sort(
      (a, b) =>
        roles.indexOf(a.link.role) - roles.indexOf(b.link.role) ||
        a.drama.release_year - b.drama.release_year,
    );
  return { events, byId, byDrama, byEvent, sources, eras, origin: data.origin, license: data.license };
}

export type EventIndex = ReturnType<typeof indexEvents>;
