import { useState } from "react";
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
  const entries = index.byDrama.get(id);
  if (!entries) return null;
  return (
    <section className="border-y border-white/10 py-4">
      <h3 className="mb-2 font-serif text-lg">
        历史事件 <small className="text-[var(--timeline-gold)]">{entries.length}</small>
      </h3>
      <div id="drama-events">
        {(expanded ? entries : entries.slice(0, 5)).map(({ event, link }) => (
          <button className="history-row border-0 text-sm" key={event.id} onClick={() => open(event.id)}>
            <span className="history-year">{eventYear(event.year)}</span>
            <span className="history-node" aria-hidden />
            <span className="flex-1">
              {event.title}
              {link.role === "历史背景" && <small className="ml-1 text-[var(--fg-muted)]">背景</small>}
            </span>
            <span className="max-w-[30%] text-xs text-[var(--fg-muted)]">{episodes(link)}</span>
            <span aria-hidden>›</span>
          </button>
        ))}
      </div>
      {entries.length > 5 && (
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
        <h2 className="font-serif text-2xl">{event.title}</h2>
        <p className="mt-2 text-sm text-[var(--timeline-gold)]">
          {index.eras.get(event.dynasty_id)?.name} · {eventYear(event.year)}
        </p>
      </div>
      <section>
        <h3 className="mb-2 font-serif text-lg">相关剧集 · {entries.length}</h3>
        {!entries.length && <p className="text-sm text-[var(--fg-muted)]">暂未找到有剧情依据的相关剧集。</p>}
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
        <details open={initial || !entries.length}>
          <summary>江山时序 · 编年原录 · {eventYear(source.year)}</summary>
          <p className="my-2">{source.headline}</p>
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
