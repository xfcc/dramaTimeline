"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Drama, Dynasty } from "@/types";
import { CategoryFilter, type Filter } from "@/components/Filter/CategoryFilter";
import { DetailDrawer } from "@/components/DetailDrawer/DetailDrawer";
import { DramaCard } from "@/components/DramaNode/DramaCard";
import { buildSearchIndex, filterRows, years } from "../../../shared/timeline.mjs";

type Row = { dynasty: Dynasty; dramas: Drama[] };
type Selection = { drama: Drama; trigger: HTMLButtonElement | null };

export function Timeline({ rows }: { rows: Row[] }) {
  const [category, setCategory] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selection | null>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const dramasInOrder = useMemo(() => rows.flatMap(row => row.dramas), [rows]);
  const counts = useMemo(() => {
    const serious = dramasInOrder.filter(d => d.category === "serious").length;
    return { all: dramasInOrder.length, serious, romance: dramasInOrder.length - serious };
  }, [dramasInOrder]);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.hash.slice(1));
      const filter = params.get("type");
      setCategory(filter === "serious" || filter === "romance" ? filter : "all");
      setQuery(params.get("q") ?? "");
      const drama = dramasInOrder.find(d => d.id === params.get("drama"));
      setSelected(drama ? { drama, trigger: null } : null);
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, [dramasInOrder]);

  function update(filter: Filter, search: string) {
    const params = new URLSearchParams();
    if (filter !== "all") params.set("type", filter);
    if (search) params.set("q", search);
    history.replaceState(history.state, "", location.pathname + location.search + (params.size ? "#" + params : ""));
    setCategory(filter);
    setQuery(search);
    setSelected(null);
  }

  function switchCategory(next: Filter) {
    const bottom = Math.max(128, toolbar.current?.getBoundingClientRect().bottom ?? 0);
    const current = Array.from(document.querySelectorAll<HTMLElement>("[data-era]"))
      .find(el => el.getBoundingClientRect().bottom > bottom + 1);
    const scrolled = current && window.scrollY > 0 && current.getBoundingClientRect().top <= bottom + 1;
    update(next, query);
    if (scrolled) requestAnimationFrame(() => current.scrollIntoView());
  }

  const openDrama = useCallback((drama: Drama, trigger: HTMLButtonElement) => {
    const params = new URLSearchParams(location.hash.slice(1));
    params.set("drama", drama.id);
    history.replaceState(history.state, "", "#" + params);
    setSelected({ drama, trigger });
  }, []);

  const term = query.trim().toLowerCase();
  const index = useMemo(() => buildSearchIndex(rows), [rows]);
  const visible: Row[] = useMemo(() => filterRows(rows, index, category, term), [rows, index, category, term]);

  // Hide an unmatched era as a unit. Only expose per-card matches inside remaining eras.
  const matches = useMemo(() => new Map(visible.map(row =>
    [row.dynasty.id, new Set(row.dramas)]
  )), [visible]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
      <h1 className="font-serif text-3xl tracking-wide">华夏剧典</h1>
      <p className="mt-3 text-sm text-[var(--fg-muted)]">从春秋到民国，按主题朝代找剧。卡片标注剧情年代，已知起点的作品按年代排列，其余附后。</p>
      <p className="mt-1 text-xs text-[var(--fg-muted)]">严肃正剧侧重历史叙事，史事演义允许在历史背景下虚构人物和情节。分类不代表史实准确度。</p>
      <div ref={toolbar} className="sticky top-0 z-30 mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[var(--bg-primary)] py-3">
        <CategoryFilter value={category} counts={counts} onChange={switchCategory} />
        <div className="flex w-full gap-2 md:w-auto">
          <input type="search" aria-label="查找剧集" placeholder="剧名、朝代或历史背景"
            value={query} onChange={event => {
              update(category, event.target.value);
              window.scrollTo(0, 0);
            }} className="min-w-0 flex-1 rounded-lg bg-white/5 px-3 py-2 md:w-60" />
          <select aria-label="跳转朝代" value="" className="rounded-lg bg-[#303036] px-2" onChange={event =>
            document.getElementById(event.target.value)?.scrollIntoView()}>
            <option value="" disabled>跳转朝代</option>
            {visible.map(({dynasty: d, dramas}) => <option key={d.id} value={d.id}>{d.name} · {dramas.length}</option>)}
          </select>
        </div>
      </div>
      {selected && <DetailDrawer {...selected} onClose={() => update(category, query)} />}
      {!visible.length && <p role="status">当前分类没有匹配的剧集。<button className="underline" onClick={() => update("all", "")}>查看全部</button></p>}
      <div data-filter={category} className="relative ml-2 border-l border-[#c9a96e]/40">
        {rows.map(({dynasty: d, dramas}) => (
          <section hidden={!matches.has(d.id)} key={d.id} id={d.id} data-era className="relative grid scroll-mt-32 gap-4 pb-10 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
            <span className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]" style={{backgroundColor: d.color}} />
            <div className="sticky top-32 self-start max-md:static">
              <h2 className="font-serif text-xl tracking-wide">{d.name}</h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{d.start_year !== null && years(d.start_year, d.end_year, "recorded")}</p>
            </div>
            <div className="flex min-w-0 flex-wrap gap-4">
              {dramas.map(drama => <DramaCard key={drama.id} drama={drama}
                hidden={!!term && matches.get(d.id)?.has(drama) === false}
                priority={drama === dramasInOrder[0] || drama === dramasInOrder[1]} onClick={openDrama} />)}
              {!matches.get(d.id)?.size && <p className="text-sm text-[var(--fg-muted)]">
                {category === "all" ? "暂无收录剧集" : "当前分类暂无剧集"}
                {category !== "all" && <button className="ml-3 underline" onClick={() => switchCategory("all")}>查看全部分类</button>}
              </p>}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
