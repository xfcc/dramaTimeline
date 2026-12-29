import { EntryLink } from "../EntryLink";
import Image from "next/image";
import type { Drama } from "@/types";

export function RelatedDrama({
  drama: d,
  role,
  extra,
  description,
  sources,
  sourceLabel,
  open,
}: {
  drama: Drama;
  role: string;
  extra?: string;
  description: string;
  sources: string[];
  sourceLabel: string;
  open: (id: string) => void;
}) {
  return (
    <div className="border-t border-white/10 py-4">
      <EntryLink kind="drama" entryId={d.id} className="group flex w-full items-start gap-3 text-left" onClick={() => open(d.id)}>
        {d.thumbnail_url && (
          <Image unoptimized src={d.thumbnail_url} width={68} height={102} alt={d.title + "海报"} className="rounded" />
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="item-title group-hover:text-[var(--timeline-gold)]">{d.title}</span>
          <span className="text-xs text-[var(--fg-muted)]">
            {d.release_year} 年版 · {d.episode_count} 集
          </span>
          <span className="text-sm text-[var(--timeline-gold)]">
            {role}
            {extra && " · " + extra}
          </span>
          <span className="narrative">{description}</span>
        </span>
        <span aria-hidden className="self-center">
          ›
        </span>
      </EntryLink>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-[var(--fg-muted)]">
        {sources.map((url, i) => (
          <a
            className="py-2 underline underline-offset-4"
            href={url}
            key={url}
            target="_blank"
            rel="noreferrer"
          >
            {sourceLabel}
            {i ? i + 1 : ""} ↗
          </a>
        ))}
      </div>
    </div>
  );
}
