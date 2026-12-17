"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Drama, DramaCategory, Dynasty } from "@/types";
import { DetailDrawer } from "@/components/DetailDrawer/DetailDrawer";
import { DramaCard } from "@/components/DramaNode/DramaCard";
import { years } from "../../../shared/timeline.mjs";

type Row = { dynasty: Dynasty; dramas: Drama[] };
type Selection = { drama: Drama; trigger: HTMLButtonElement | null };

const labels = { all: "全部", serious: "正剧", romance: "演义" };
type Filter = "all" | DramaCategory;

function setAddress(category: Filter, id?: string) {
  const params = new URLSearchParams();
  if (category !== "all") params.set("type", category);
  if (id) params.set("drama", id);
  history.replaceState(history.state, "", location.pathname + location.search + (params.size ? "#" + params : ""));
}

export function Timeline({ rows }: { rows: Row[] }) {
  const [category, setCategory] = useState<Filter>("all");
  const toolbar = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Selection | null>(null);
  const dramasInOrder = useMemo(() => rows.flatMap(row => row.dramas), [rows]);

  const counts = useMemo(() => {
    const serious = dramasInOrder.filter(d => d.category === "serious").length;
    return { all: dramasInOrder.length, serious, romance: dramasInOrder.length - serious };
  }, [dramasInOrder]);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.hash.slice(1));
      const id = params.get("drama");
      const drama = dramasInOrder.find(d => d.id === id);
      const type = params.get("type");
      const filter = type === "serious" || type === "romance" ? type : "all";
      const next = drama && filter !== "all" ? drama.category : filter;
      if (params.has("q") || params.has("type") || id) setAddress(next, drama?.id);
      setCategory(next);
      setSelected(drama ? { drama, trigger: null } : null);
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, [dramasInOrder]);

  const pendingEra = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    pendingEra.current?.scrollIntoView();
    pendingEra.current = null;
  }, [category]);

  function switchCategory(next: Filter) {
    if (next === category) return;
    const bar = toolbar.current;
    // Preserve the current era when the preceding sections change height.
    pendingEra.current = bar && bar.getBoundingClientRect().top <= 0
      ? Array.from(document.querySelectorAll<HTMLElement>("[data-era]"))
        .find(el => el.getBoundingClientRect().bottom > Math.max(bar.offsetHeight, 80) + 1) ?? null
      : null;
    setCategory(next);
    setAddress(next);
  }

  function closeDrama() {
    setAddress(category);
    setSelected(null);
  }

  const openDrama = useCallback((drama: Drama, trigger: HTMLButtonElement) => {
    setAddress(category, drama.id);
    setSelected({ drama, trigger });
  }, [category]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
      <h1 className="font-serif text-3xl tracking-wide">华夏剧典</h1>
      <p className="mt-3 mb-2 text-sm text-[var(--fg-muted)]">按主要剧情所处的时代排列，卡片标出故事跨度。</p>
      <div role="group" aria-label="剧集类型" ref={toolbar}
        className="sticky top-0 z-20 mb-6 flex gap-1 border-b border-white/10 bg-[var(--bg-primary)] py-3">
        {(Object.keys(labels) as Filter[]).map(key => (
          <button key={key} type="button" aria-pressed={category === key} onClick={() => switchCategory(key)}
            className="rounded-full px-3 py-2 text-sm text-[var(--fg-muted)] aria-pressed:bg-white/10 aria-pressed:text-[var(--timeline-gold)]">
            {labels[key]} {counts[key]}
          </button>
        ))}
      </div>
      {selected && <DetailDrawer {...selected} onClose={closeDrama} />}
      <div className="relative ml-2 border-l border-[#c9a96e]/40">
        {rows.map(({dynasty: d, dramas}) => (
          <section key={d.id} id={d.id} data-era className="relative grid scroll-mt-20 gap-4 pb-10 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
            <span className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]" style={{backgroundColor: d.color}} />
            <div className="sticky top-20 self-start max-md:static">
              <h2 className="font-serif text-xl tracking-wide">{d.name}</h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{d.end_year === null ? `${d.start_year}年至今` : years(d.start_year, d.end_year, "recorded")}</p>
            </div>
            <div className="flex min-w-0 flex-wrap gap-4">
              {dramas.filter(drama => category === "all" || drama.category === category).map(drama => <DramaCard key={drama.id} drama={drama}
                priority={drama === dramasInOrder[0] || drama === dramasInOrder[1]} onClick={openDrama} />)}
              {!dramas.length ? <p className="text-sm text-[var(--fg-muted)]">暂无收录剧集</p>
                : category !== "all" && !dramas.some(d => d.category === category) && (
                  <p className="text-sm text-[var(--fg-muted)]">暂无{labels[category]}</p>
                )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
