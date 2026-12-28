"use client";

import { activateWithSpace } from "../EntryLink";
import { ExplorerSchema } from "./ExplorerSchema";
import Link from "next/link";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import type { Drama, DramaCategory, Dynasty } from "@/types";
import { EventList, PeopleList } from "./HistoryList";
import { indexPeople } from "@/lib/people";
import { useReveal } from "../useReveal";
import { useCatalog } from "./useCatalog";
import type { EventIndex } from "@/lib/events";
import type { PeopleIndex } from "@/lib/people";
import { useExplorer, type Entry } from "./useExplorer";
import { indexEvents } from "@/lib/events";
import { DetailModal } from "@/components/DetailModal/DetailModal";
import { DramaCard } from "@/components/DramaNode/DramaCard";
import { publicPath } from "../../../shared/urls.mjs";
import { years } from "../../../shared/timeline.mjs";

type Row = { dynasty: Dynasty; dramas: Drama[] };
const modes = { timeline: "朝代时间轴", events: "历史事件", people: "历史人物" };
const labels = { all: "全部", serious: "正剧", romance: "演义" };
type Filter = "all" | DramaCategory;

type Props = {
  origin: string;
  periods: string[];
  rows: Row[];
  mode?: keyof typeof modes;
  entry?: Entry;
  seed?: { people: PeopleIndex | null; events: EventIndex | null };
};
const noDramas: Drama[] = [];
const noEras: Dynasty[] = [];
const asRows = (rows: Row[]) => rows;

export function Timeline({ origin, periods, rows: initialRows, mode: initialMode = "timeline", entry, seed }: Props) {
  const timeline = useCatalog("/timeline.json", "时间轴", !!entry, asRows, noDramas, noEras);
  const rows = timeline.index ?? initialRows;
  const readyRows = !entry || !!timeline.index;
  const toolbar = useRef<HTMLDivElement>(null);

  const dramasInOrder = useMemo(() => rows.flatMap((row) => row.dramas), [rows]);

  const counts = useMemo(() => {
    const serious = dramasInOrder.filter((d) => d.category === "serious").length;
    return { all: dramasInOrder.length, serious, romance: dramasInOrder.length - serious };
  }, [dramasInOrder]);

  const { view, detail, open, change } = useExplorer(dramasInOrder, initialMode, entry);
  const { category, mode } = view;
  const eras = useMemo(() => rows.map((r) => r.dynasty), [rows]);
  // Detail seeds contain only one article. Never use them for a full directory.
  const sameEntry = entry && detail?.kind === entry.kind && detail.id === entry.id;
  const events = useCatalog(
    "/events.json",
    "历史事件",
    readyRows && (!!entry || !seed?.events) &&
      (mode === "events" || (!sameEntry && (detail?.kind === "event" || detail?.kind === "drama"))),
    indexEvents,
    dramasInOrder,
    eras,
  );
  const people = useCatalog(
    "/people.json",
    "历史人物",
    readyRows && (!!entry || !seed?.people) &&
      (mode === "people" || (!sameEntry && (detail?.kind === "person" || detail?.kind === "drama"))),
    indexPeople,
    dramasInOrder,
    eras,
  );

  const allEvents = events.index ?? (!entry ? seed?.events : null);
  const allPeople = people.index ?? (!entry ? seed?.people : null);
  const index = (sameEntry ? seed?.events : allEvents) ?? null;
  const profiles = (sameEntry ? seed?.people : allPeople) ?? null;
  const loading = events.loading;

  // Old shared links may refer to an entry that has no related drama.
  const missing =
    (detail?.kind === "person" && profiles && !profiles.byPerson.has(detail.id)) ||
    (detail?.kind === "event" && index && !index.byEvent.has(detail.id));
  useLayoutEffect(() => {
    if (missing) location.replace(detail?.kind === "person" ? "/people/" : "/events/");
  }, [missing, detail]);

  const pendingEra = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    pendingEra.current?.scrollIntoView();
    pendingEra.current = null;
  }, [category]);

  const ready = mode === "timeline" || !!(mode === "events" ? index : profiles);
  const filter = mode === "timeline" ? category : view[mode].era;
  const catalog = useReveal<HTMLElement>("catalog", `${mode}:${filter}:${ready}`);

  function switchCategory(next: Filter) {
    if (next === category) return;
    const bar = toolbar.current;
    // Preserve the current era when the preceding sections change height.
    pendingEra.current =
      bar && bar.getBoundingClientRect().top <= 0
        ? (Array.from(document.querySelectorAll<HTMLElement>("[data-era]")).find(
            (el) => el.getBoundingClientRect().bottom > Math.max(bar.offsetHeight, 80) + 1,
          ) ?? null)
        : null;
    change({ ...view, category: next });
  }

  const openDrama = useCallback(
    (drama: Drama, trigger: HTMLAnchorElement) => {
      open("drama", drama.id, trigger);
    },
    [open],
  );

  const Brand = detail ? "div" : "h1";
  return (
    <section ref={catalog} className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-14">
      {!missing && <ExplorerSchema origin={origin} mode={mode} detail={detail}
        dramas={dramasInOrder} people={profiles} events={index} />}
      <Brand className="catalog-brand">华夏剧典</Brand>
      <nav aria-label="浏览方式" className="mt-5 flex justify-between sm:justify-start sm:gap-9">
        {(["timeline", "events", "people"] as const).map((key) => (
          <a
            href={key === "timeline" ? "/" : "/" + key + "/"}
            key={key}
            className="browse-mode max-sm:text-base"
            aria-current={mode === key ? "page" : undefined}
            onKeyDown={activateWithSpace}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              change({ ...view, mode: key });
            }}
          >
            {modes[key]}
          </a>
        ))}
      </nav>
      {detail && !missing && (
        <DetailModal
          trigger={detail.trigger}
          reading={detail.reading}
          depth={detail.depth}
          onClose={() => history.go(-detail.depth)}
          onBack={() => history.back()}
          navigate={(kind, id, position) => {
            if (!readyRows) location.assign(publicPath(kind, id));
            else open(kind, id, detail.trigger, position);
          }}
          index={index}
          people={profiles}
          personId={detail.kind === "person" ? detail.id : undefined}
          peopleLoading={profiles ? <p>未找到这位历史人物。</p> : people.loading}
          loading={index ? <p>未找到这条历史事件。</p> : loading}
          drama={detail.kind === "drama" ? dramasInOrder.find((d) => d.id === detail.id) : undefined}
          event={detail.kind === "event" ? index?.byId.get(detail.id) : undefined}
        />
      )}
      {!readyRows ? (detail ? null : timeline.loading) : mode === "people" ? (
        allPeople ? (
          <PeopleList
            index={allPeople}
            filters={view.people}
            change={(people) => {
              change({ ...view, people });
              window.scrollTo(0, 0);
            }}
            open={(id, trigger) => open("person", id, trigger)}
          />
        ) : (
          people.loading
        )
      ) : mode === "events" ? (
        allEvents ? (
          <EventList
            index={allEvents}
            filters={view.events}
            change={(filters) => {
              change({ ...view, events: filters });
              window.scrollTo(0, 0);
            }}
            open={(id, trigger) => open("event", id, trigger)}
          />
        ) : (
          loading
        )
      ) : (
        <>
          <p className="mt-4 mb-1 text-sm leading-6 text-pretty text-[var(--fg-muted)]">
            按<Link prefetch={false} href="/dramas/">主要剧情</Link>所处的<Link prefetch={false} href="/dynasties/">时期</Link>排列。同一时期，不同政权的故事放在一起看。
          </p>
          <div
            role="group"
            aria-label="剧集类型"
            ref={toolbar}
            className="catalog-tools flex gap-1"
          >
            {(Object.keys(labels) as Filter[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => switchCategory(key)}
                className="category-option"
              >
                {labels[key]} {counts[key]}
              </button>
            ))}
          </div>

          <div className="catalog-list relative ml-2 border-l border-[#c9a96e]/40">
            {rows.map(({ dynasty: d, dramas }) => (
              <section
                key={d.id}
                id={d.id}
                data-era
                className="relative grid scroll-mt-20 gap-4 pb-10 pl-5 md:grid-cols-[12rem_1fr] md:pl-10"
              >
                <span
                  className="era-marker"
                  style={{ backgroundColor: d.color }}
                />
                <div className="sticky top-20 self-start max-md:static">
                  <h2 className="era-title">
                    {!periods.includes(d.id) ? d.name : <a href={publicPath("dynasty", d.id)}>{d.name}</a>}
                    {["北宋", "南宋", "西汉", "西晋"].includes(d.name) && "时期"}
                  </h2>
                  <p className="mt-1 text-sm tabular-nums text-[var(--fg-muted)]">
                    {d.end_year === null
                      ? `${d.start_year}年至今`
                      : years(d.start_year, d.end_year, "recorded")}
                  </p>
                  {d.context && (
                    <p className="mt-2 era-context">{d.context}</p>
                  )}
                </div>
                <div className="poster-grid">
                  {dramas
                    .filter((drama) => category === "all" || drama.category === category)
                    .map((drama) => (
                      <DramaCard
                        key={drama.id}
                        drama={drama}
                        priority={drama === dramasInOrder[0] || drama === dramasInOrder[1]}
                        onClick={openDrama}
                      />
                    ))}
                  {!dramas.length ? (
                    <p className="col-span-full text-sm text-[var(--fg-muted)]">暂无收录剧集</p>
                  ) : (
                    category !== "all" &&
                    !dramas.some((d) => d.category === category) && (
                      <p className="col-span-full text-sm text-[var(--fg-muted)]">暂无{labels[category]}</p>
                    )
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
