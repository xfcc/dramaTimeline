import type { DramaCategory } from "@/types";

export type Filter = DramaCategory | "all";
const labels = { all: "全部", serious: "严肃正剧", romance: "史事演义" };

export function CategoryFilter({ value, counts, onChange }: {
  value: Filter;
  counts: Record<Filter, number>;
  onChange: (value: Filter) => void;
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="创作类型">
      {(Object.keys(labels) as Filter[]).map(key => (
        <button key={key} type="button" aria-pressed={value === key}
          className="rounded-full px-2 py-2 text-sm text-[var(--fg-muted)] aria-pressed:bg-white/10 aria-pressed:text-[var(--timeline-gold)]"
          onClick={() => onChange(key)}>
          {labels[key]} {counts[key]}
        </button>
      ))}
    </div>
  );
}
