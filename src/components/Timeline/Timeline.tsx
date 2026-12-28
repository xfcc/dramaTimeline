"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Drama, DramaCategory, Dynasty } from "@/types";
import { EventList } from "./EventList";
import { useExplorer } from "./useExplorer";
import { indexEvents, type EventIndex } from "@/lib/events";
import { DetailDrawer } from "@/components/DetailDrawer/DetailDrawer";
import { DramaCard } from "@/components/DramaNode/DramaCard";
import { years } from "../../../shared/timeline.mjs";

type Row = { dynasty: Dynasty; dramas: Drama[] };
const labels = { all: "全部", serious: "正剧", romance: "演义" };
type Filter = "all" | DramaCategory;

export function Timeline({ rows }: { rows: Row[] }) {
  const toolbar = useRef<HTMLDivElement>(null);

  const dramasInOrder = useMemo(() => rows.flatMap((row) => row.dramas), [rows]);

  const counts = useMemo(() => {
    const serious = dramasInOrder.filter((d) => d.category === "serious").length;
    return { all: dramasInOrder.length, serious, romance: dramasInOrder.length - serious };
  }, [dramasInOrder]);

  const { view, detail, open, change } = useExplorer(dramasInOrder);
  const { category, events, filters } = view;
  const [index, setIndex] = useState<EventIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const needed = events || !!detail;
  useEffect(() => {
    if (!needed || index || failed) return;
    const controller = new AbortController();
    fetch("/events.json", { signal: controller.signal, cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("events.json");
        return response.json();
      })
      .then((data) =>
        setIndex(
          indexEvents(
            data,
            dramasInOrder,
            rows.map((r) => r.dynasty),
          ),
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [needed, index, failed, dramasInOrder, rows]);

  const loading = failed ? (
    <p role="alert">
      历史事件加载失败。
      <button className="event-action" onClick={() => setFailed(false)}>
        重试
      </button>
    </p>
  ) : (
    <p role="status" className="text-sm text-[var(--fg-muted)]">
      正在加载历史事件…
    </p>
  );

  const pendingEra = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    pendingEra.current?.scrollIntoView();
    pendingEra.current = null;
  }, [category]);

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
    (drama: Drama, trigger: HTMLButtonElement) => {
      open("drama", drama.id, trigger);
    },
    [open],
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
      <h1 className="font-serif text-3xl tracking-wide">华夏剧典</h1>
      <nav aria-label="浏览方式" className="mt-5 flex gap-7">
        {[false, true].map((mode) => (
          <button
            key={String(mode)}
            className="browse-mode"
            aria-pressed={events === mode}
            onClick={() => change({ ...view, events: mode })}
          >
            {mode ? "历史事件" : "朝代时间轴"}
          </button>
        ))}
      </nav>
      {detail && (
        <DetailDrawer
          trigger={detail.trigger}
          reading={detail.reading}
          depth={detail.depth}
          onClose={() => history.go(-detail.depth)}
          onBack={() => history.back()}
          navigate={(kind, id, position) => open(kind, id, detail.trigger, position)}
          index={index}
          loading={index ? <p>未找到这条历史事件。</p> : loading}
          drama={detail.kind === "drama" ? dramasInOrder.find((d) => d.id === detail.id) : undefined}
          event={detail.kind === "event" ? index?.byId.get(detail.id) : undefined}
        />
      )}
      {events ? (
        index ? (
          <EventList
            index={index}
            filters={filters}
            change={(filters) => {
              change({ ...view, filters });
              window.scrollTo(0, 0);
            }}
            open={(id, trigger) => open("event", id, trigger)}
          />
        ) : (
          loading
        )
      ) : (
        <>
          <p className="mt-3 mb-2 text-sm text-[var(--fg-muted)]">
            按主要剧情所处的时期排列。同一时期，不同政权的故事放在一起看。
          </p>
          <div
            role="group"
            aria-label="剧集类型"
            ref={toolbar}
            className="sticky top-0 z-20 mb-6 flex gap-1 border-b border-white/10 bg-[var(--bg-primary)] py-3"
          >
            {(Object.keys(labels) as Filter[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={category === key}
                onClick={() => switchCategory(key)}
                className="rounded-full px-3 py-2 text-sm text-[var(--fg-muted)] aria-pressed:bg-white/10 aria-pressed:text-[var(--timeline-gold)]"
              >
                {labels[key]} {counts[key]}
              </button>
            ))}
          </div>

          <div className="relative ml-2 border-l border-[#c9a96e]/40">
            {rows.map(({ dynasty: d, dramas }) => (
              <section
                key={d.id}
                id={d.id}
                data-era
                className="relative grid scroll-mt-20 gap-4 pb-10 pl-5 md:grid-cols-[12rem_1fr] md:pl-10"
              >
                <span
                  className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]"
                  style={{ backgroundColor: d.color }}
                />
                <div className="sticky top-20 self-start max-md:static">
                  <h2 className="font-serif text-xl tracking-wide">
                    {d.name}
                    {["北宋", "南宋", "西汉", "西晋"].includes(d.name) && "时期"}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--fg-muted)]">
                    {d.end_year === null
                      ? `${d.start_year}年至今`
                      : years(d.start_year, d.end_year, "recorded")}
                  </p>
                  {d.context && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">{d.context}</p>
                  )}
                </div>
                <div className="flex min-w-0 flex-wrap gap-4">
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
                    <p className="text-sm text-[var(--fg-muted)]">暂无收录剧集</p>
                  ) : (
                    category !== "all" &&
                    !dramas.some((d) => d.category === category) && (
                      <p className="text-sm text-[var(--fg-muted)]">暂无{labels[category]}</p>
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
