"use client";

import { EntryLink } from "../EntryLink";
import { memo } from "react";
import { years } from "../../../shared/timeline.mjs";
import { TextPoster } from "@/components/TextPoster";
import type { Drama } from "@/types";

export const DramaCard = memo(function DramaCard({
  drama,
  onClick,
  priority,
}: {
  drama: Drama;
  onClick: (drama: Drama, trigger: HTMLAnchorElement) => void;
  priority: boolean;
}) {
  const poster = drama.thumbnail_url ?? drama.poster_url;
  const showPolities = drama.polities.length <= 3 &&
    !drama.polities.includes(drama.mainEra === "民国" ? "中华民国" : drama.mainEra) &&
    !drama.story_period?.includes(drama.polities[0]);
  return (
    <EntryLink kind="drama" entryId={drama.id}
      data-drama-id={drama.id}
      onClick={(event) => onClick(drama, event.currentTarget)}
      className="drama-card"
    >
      <div className="card-poster">
        {poster ? (
          // Static WebP variants are generated offline and already sized for 2x displays.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt={drama.title + "海报"} width={120} height={180} decoding="async"
            loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} />
        ) : (
          <TextPoster drama={drama} />
        )}
        {drama.douban_rating != null && (
          <div className="card-rating">{drama.douban_rating.toFixed(1)}</div>
        )}
      </div>
      <p className="card-title">{drama.title}</p>
      <p className="card-period">
        {years(drama.story_start_year, drama.story_end_year, drama.time_basis, drama.story_period)}
      </p>
      {showPolities && (
        <p className="mt-1 text-xs text-[var(--timeline-gold)]">{drama.polities.join(" · ")}</p>
      )}
    </EntryLink>
  );
});
