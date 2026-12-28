import { PageSchema } from "../PageSchema";
import type { Drama } from "@/types";
import type { Entry } from "./useExplorer";
import type { EventIndex } from "@/lib/events";
import type { PeopleIndex } from "@/lib/people";
import { directoriesText, dramaText, eventText, personText } from "@/lib/pageText";
import { publicPath } from "../../../shared/urls.mjs";

export function ExplorerSchema({ origin, mode, detail, dramas, people, events }: {
  origin: string; mode: "timeline" | "people" | "events"; detail: Entry | null;
  dramas: Drama[]; people: PeopleIndex | null; events: EventIndex | null;
}) {
  const id = detail?.id;
  const d = detail?.kind === "drama" ? dramas.find(row => row.id === id) : undefined;
  const p = detail?.kind === "person" ? people?.byId.get(detail.id) : undefined;
  const e = detail?.kind === "event" ? events?.byId.get(detail.id) : undefined;
  const route = detail ?? (mode === "timeline" ? undefined :
    { kind: mode === "people" ? "person" as const : "event" as const });
  const text = d ? dramaText(d) : p ? personText(people!, p.key) : e ? eventText(events!, e.id) : directoriesText[mode];
  if (d) return <PageSchema origin={origin} route={route} text={text} entity={{
    "@type": "TVSeries", name: d.title, numberOfEpisodes: d.episode_count,
    description: d.historical_anchor, image: d.poster_url ? origin + d.poster_url : undefined,
  }} />;
  if (p) return <PageSchema origin={origin} route={route} text={text} entity={{
    "@type": "Person", name: p.zh, alternateName: p.aliases, description: p.descZh,
  }} />;
  if (e) return <PageSchema origin={origin} route={route} text={text} entity={{
    "@type": "Event", name: e.title, description: text[1],
  }} />;
  if (detail) return null;
  const items = mode === "people" ? people?.people.map(p => publicPath("person",p.key)) :
    mode === "events" ? events?.events.map(e => publicPath("event",e.id)) :
    dramas.map(d => publicPath("drama", d.id));
  return <PageSchema origin={origin} route={route} text={text} items={items} />;
}
