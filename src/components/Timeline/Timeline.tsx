"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Drama, Dynasty } from "@/types";
import { DetailDrawer } from "@/components/DetailDrawer/DetailDrawer";
import { DramaCard } from "@/components/DramaNode/DramaCard";
import { years } from "../../../shared/timeline.mjs";

type Row = { dynasty: Dynasty; dramas: Drama[] };
type Selection = { drama: Drama; trigger: HTMLButtonElement | null };

export function Timeline({ rows }: { rows: Row[] }) {
  const [selected, setSelected] = useState<Selection | null>(null);
  const dramasInOrder = useMemo(() => rows.flatMap(row => row.dramas), [rows]);

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(location.hash.slice(1));
      const id = params.get("drama");
      const drama = dramasInOrder.find(d => d.id === id);
      if (params.has("q") || params.has("type") || (id && !drama)) {
        history.replaceState(history.state, "", drama ? "#drama=" + drama.id : location.pathname + location.search);
      }
      setSelected(drama ? { drama, trigger: null } : null);
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, [dramasInOrder]);

  function closeDrama() {
    history.replaceState(history.state, "", location.pathname + location.search);
    setSelected(null);
  }

  const openDrama = useCallback((drama: Drama, trigger: HTMLButtonElement) => {
    history.replaceState(history.state, "", "#drama=" + drama.id);
    setSelected({ drama, trigger });
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
      <h1 className="font-serif text-3xl tracking-wide">华夏剧典</h1>
      <p className="mt-3 mb-8 text-sm text-[var(--fg-muted)]">从春秋到民国，按故事发生的朝代看剧。</p>
      {selected && <DetailDrawer {...selected} onClose={closeDrama} />}
      <div className="relative ml-2 border-l border-[#c9a96e]/40">
        {rows.map(({dynasty: d, dramas}) => (
          <section key={d.id} id={d.id} data-era className="relative grid gap-4 pb-10 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
            <span className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]" style={{backgroundColor: d.color}} />
            <div className="sticky top-6 self-start max-md:static">
              <h2 className="font-serif text-xl tracking-wide">{d.name}</h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{d.start_year !== null && years(d.start_year, d.end_year, "recorded")}</p>
            </div>
            <div className="flex min-w-0 flex-wrap gap-4">
              {dramas.map(drama => <DramaCard key={drama.id} drama={drama}
                priority={drama === dramasInOrder[0] || drama === dramasInOrder[1]} onClick={openDrama} />)}
              {!dramas.length && <p className="text-sm text-[var(--fg-muted)]">暂无收录剧集</p>}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
