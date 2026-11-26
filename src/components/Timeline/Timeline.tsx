"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

import type { Drama, DramaCategory, Dynasty } from "@/types";
import { CategoryFilter } from "@/components/Filter/CategoryFilter";
import { DetailDrawer } from "@/components/DetailDrawer/DetailDrawer";
import { DramaCard } from "@/components/DramaNode/DramaRow";

/* ─── Layout: left = timeline axis, right = drama area ─── */

/* ─── Dynasty tree ─── */

type DynastyNode = {
  dynasty: Dynasty;
  children: DynastyNode[];
};

function buildTree(dynasties: Dynasty[]): DynastyNode[] {
  const childrenMap = new Map<string, Dynasty[]>();
  const roots: Dynasty[] = [];

  for (const d of dynasties) {
    if (d.parent_id == null) {
      roots.push(d);
    } else {
      const list = childrenMap.get(d.parent_id) ?? [];
      list.push(d);
      childrenMap.set(d.parent_id, list);
    }
  }

  function build(dynasty: Dynasty): DynastyNode {
    const children = (childrenMap.get(dynasty.id) ?? [])
      .sort((a, b) => a.display_order - b.display_order)
      .map((c) => build(c));
    return { dynasty, children };
  }

  return roots.sort((a, b) => a.display_order - b.display_order).map(build);
}

function collectDescendantIds(node: DynastyNode): string[] {
  return [node.dynasty.id, ...node.children.flatMap(collectDescendantIds)];
}

function formatYear(year: number) {
  if (year < 0) return `前${Math.abs(year)}`;
  return String(year);
}

/* ─── Row type for two-column layout ─── */

type TimelineRow = {
  key: string;
  left: React.ReactNode;
  right: React.ReactNode;
};

/* ─── Root ─── */

export function Timeline({
  dynasties,
  dramas,
}: {
  dynasties: Dynasty[];
  dramas: Drama[];
}) {
  const tree = useMemo(() => buildTree(dynasties), [dynasties]);
  const [category, setCategory] = useState<DramaCategory>("serious");
  const [selectedDrama, setSelectedDrama] = useState<{
    drama: Drama;
    trigger: HTMLButtonElement;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [lineHeight, setLineHeight] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 10%", "end 50%"],
  });
  const beamHeight = useTransform(scrollYProgress, [0, 1], [0, lineHeight]);
  const beamOpacity = useTransform(scrollYProgress, [0, 0.1], [0, 1]);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      if (containerRef.current)
        setLineHeight(containerRef.current.clientHeight);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const rows = useMemo(
    () => buildTimelineRows(tree, dramas, category, (drama, trigger) => {
      setSelectedDrama({ drama, trigger });
    }),
    [tree, dramas, category],
  );

  return (
    <section className="min-h-screen">
      <div className="px-4 py-8 md:py-12 md:pr-10 md:pl-[clamp(80px,10vw,200px)]">
        <header className="mb-10 max-w-4xl md:mb-16">
          <div className="flex flex-col items-start gap-4 md:flex-row md:justify-between md:gap-6">
            <div>
              <h1 className="font-[family-name:var(--font-noto-serif)] text-3xl tracking-wide text-[color:var(--fg-primary)]">
                华夏剧典
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--fg-muted)]">
                以朝代为锚点，纵览从战国到民国的历史剧图谱。
              </p>
            </div>
            <div className="pt-1">
              <CategoryFilter value={category} onChange={setCategory} />
            </div>
          </div>
        </header>

        {selectedDrama && (
          <DetailDrawer
            drama={selectedDrama.drama}
            trigger={selectedDrama.trigger}
            dynasties={dynasties}
            onClose={() => setSelectedDrama(null)}
          />
        )}

        <div ref={containerRef} className="relative pb-6">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10">
            <div
              className="absolute top-0 left-[7px] w-px md:left-8"
              style={{
                height: "100%",
                background:
                  "color-mix(in oklab, var(--timeline-gold) 45%, transparent)",
              }}
            />
            <motion.div
              className="absolute top-0 left-[7px] w-px origin-top md:left-8"
              style={{
                height: beamHeight,
                opacity: beamOpacity,
                background:
                  "linear-gradient(to bottom, transparent, var(--timeline-gold) 10%, var(--timeline-gold) 90%, transparent)",
              }}
            />
          </div>

          <div
            className="grid grid-cols-[minmax(0,1fr)] md:auto-rows-[minmax(60px,auto)] md:grid-cols-[280px_minmax(0,1fr)]"
          >
            {/* Row pairs: left cell (col 1) + right cell (col 2); content z-20 so above axis */}
            {rows.map((r, i) => [
              <div
                key={`${r.key}-left`}
                className="relative z-20 pb-3 md:col-start-1 md:row-start-[var(--timeline-row)] md:pb-0"
                style={{ "--timeline-row": i + 1 } as React.CSSProperties}
              >
                {r.left}
              </div>,
              <div
                key={`${r.key}-right`}
                className="min-w-0 pl-7 md:col-start-2 md:row-start-[var(--timeline-row)] md:pl-6"
                style={{ "--timeline-row": i + 1 } as React.CSSProperties}
              >
                <div className={i === rows.length - 1 ? "" : "pb-6"}>{r.right}</div>
              </div>,
            ])}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Build flat rows for two-column grid ─── */

function buildTimelineRows(
  tree: DynastyNode[],
  dramas: Drama[],
  category: DramaCategory,
  onDramaClick: (drama: Drama, trigger: HTMLButtonElement) => void,
): TimelineRow[] {
  const out: TimelineRow[] = [];

  for (const node of tree) {
    const allIds = new Set(collectDescendantIds(node));
    const dynastyDramas = dramas
      .filter((d) => allIds.has(d.dynasty_id))
      .filter((d) => d.category === category);
    out.push({
      key: `simple-${node.dynasty.id}`,
      left: (
        <LeftCellMain dynasty={node.dynasty} />
      ),
      right: (
        <RightCellDramas
          dramas={dynastyDramas}
          onDramaClick={onDramaClick}
        />
      ),
    });
  }

  return out;
}

/* ─── Left cell: main axis dot + label ─── */

function LeftCellMain({ dynasty }: { dynasty: Dynasty }) {
  return (
    <div className="relative z-20 pt-1 pl-7 md:h-full md:pl-20">
      <div
        className="absolute top-2.5 left-0 h-3.5 w-3.5 rounded-full border-2 md:left-[25px]"
        style={{
          backgroundColor: dynasty.color,
          borderColor:
            "color-mix(in oklab, var(--timeline-gold) 60%, transparent)",
        }}
      />
      <div className="md:sticky md:top-20">
        <h3
          className="font-[family-name:var(--font-noto-serif)] text-lg tracking-wide md:text-xl"
          style={{ color: dynasty.color }}
        >
          {dynasty.name}
        </h3>
        <p className="mt-1 text-xs text-[color:var(--fg-muted)]">
          {formatYear(dynasty.start_year)} – {formatYear(dynasty.end_year)}
        </p>
      </div>
    </div>
  );
}

/* ─── Right cell: drama list (aligned column) ─── */

function RightCellDramas({
  dramas,
  onDramaClick,
}: {
  dramas: Drama[];
  onDramaClick: (drama: Drama, trigger: HTMLButtonElement) => void;
}) {
  return (
    <div className="min-w-0 max-w-2xl pt-0.5">
      {dramas.length > 0 ? (
        <div className="flex flex-wrap gap-4">
          {dramas.map((drama) => (
            <DramaCard
              key={drama.id}
              drama={drama}
              onClick={onDramaClick}
            />
          ))}
        </div>
      ) : (
        <div className="max-w-[280px] rounded-lg border border-dashed border-white/10 py-4 text-center text-xs text-[color:var(--fg-muted)]/60">
          暂无收录剧集
        </div>
      )}
    </div>
  );
}
