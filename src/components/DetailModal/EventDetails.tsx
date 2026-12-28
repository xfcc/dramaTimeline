import { EntryLink } from "../EntryLink";
import { publicPath } from "../../../shared/urls.mjs";
import { useReveal } from "../useReveal";
import { useState } from "react";
import { useStaticReading } from "./useStaticReading";
import { RelatedDrama } from "./RelatedDrama";
import { episodes, eventYear, type EventIndex, type HistoricEvent } from "@/lib/events";

export function DramaEvents({
  index,
  id,
  initial,
  open,
}: {
  index: EventIndex;
  id: string;
  initial: boolean;
  open: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(initial);
  const staticReading = useStaticReading();
  const section = useReveal<HTMLDivElement>("section", expanded);
  const entries = index.byDrama.get(id);
  if (!entries) return null;
  return (
    <section className="border-t border-white/10 pt-4">
      <h3 className="mb-2 font-medium text-lg">
        历史事件 <small className="text-[var(--timeline-gold)]">{entries.length}</small>
      </h3>
      <div ref={section} id="drama-events">
        {(expanded || staticReading ? entries : entries.slice(0, 5)).map(({ event, link }) => (
          <EntryLink kind="event" entryId={event.id} className="history-row border-0 text-sm" key={event.id} onClick={() => open(event.id)}>
            <span className="history-year">{eventYear(event.year)}</span>
            <span className="history-node" aria-hidden />
            <span className="flex-1">
              <span className="entry-name">{event.title}</span>
              {link.role === "历史背景" && <small className="ml-1 text-[var(--fg-muted)]">背景</small>}
            </span>
            <span className="max-w-[30%] text-xs text-[var(--fg-muted)]">{episodes(link)}</span>
            <span aria-hidden>›</span>
          </EntryLink>
        ))}
      </div>
      {!staticReading && entries.length > 5 && (
        <button
          className="event-action w-full"
          aria-expanded={expanded}
          aria-controls="drama-events"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "收起历史事件 ↑" : "展开全部 " + entries.length + " 个历史事件 ↓"}
        </button>
      )}
    </section>
  );
}

export function EventDetails({
  index,
  event,
  initial,
  open,
}: {
  index: EventIndex;
  event: HistoricEvent;
  initial: boolean;
  open: (id: string) => void;
}) {
  const source = index.sources.get(event.source_id)!;
  const entries = index.byEvent.get(event.id) ?? [];
  return (
    <>
      <div>
        <h1 className="entry-title">{event.title}</h1>
        <p className="mt-2 text-sm text-[var(--timeline-gold)]">
          <a href={publicPath("dynasty", event.dynasty_id)}>{index.eras.get(event.dynasty_id)?.name}</a> · {eventYear(event.year)}
        </p>
      </div>
      <section className="related-list">
        <h3 className="mb-2 font-medium text-lg">相关剧集 · {entries.length}</h3>
        {entries.map(({ drama: d, link }) => (
          <RelatedDrama
            key={d.id}
            drama={d}
            role={link.role}
            extra={episodes(link)}
            description={link.description}
            sources={[link.source, ...(link.additional_sources ?? [])]}
            sourceLabel="剧情依据"
            open={open}
          />
        ))}
      </section>
      <div className="space-y-3 text-sm leading-6 text-[var(--fg-muted)]">
        <details open={initial}>
          <summary>江山时序 · 编年原录 · {eventYear(source.year)}</summary>
          <p className="my-2 history-text">{source.headline}</p>
          <a
            className="underline"
            href={index.origin.url + "#L" + source.line}
            target="_blank"
            rel="noreferrer"
          >
            查看原文 ↗
          </a>
        </details>
        <a
          className="block text-[var(--timeline-gold)]"
          href={"https://deanchen.me/jiangshan-map/?year=" + event.year}
          target="_blank"
          rel="noreferrer"
        >
          查看{eventYear(event.year)}的历史地图 ↗
        </a>
        <p className="text-xs">
          {index.origin.copyright} · {index.origin.license}
        </p>
      </div>
    </>
  );
}
