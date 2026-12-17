"use client";

import { memo } from "react";
import { years } from "../../../shared/timeline.mjs";
import { TextPoster } from "@/components/TextPoster";
import type { Drama } from "@/types";

export const DramaCard = memo(function DramaCard({
  drama,
  onClick,
  priority,
  hidden,
}: {
  drama: Drama;
  onClick: (drama: Drama, trigger: HTMLButtonElement) => void;
  priority: boolean;
  hidden: boolean;
}) {
  const poster = drama.thumbnail_url ?? drama.poster_url;
  return (
    <button
      type="button"
      data-drama-id={drama.id}
      onClick={(event) => onClick(drama, event.currentTarget)}
      hidden={hidden}
      className={`drama-card ${drama.category}`}
    >
      <div className="card-poster">
        {poster ? (
          // Static WebP variants are generated offline and already sized for 2x displays.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" width={120} height={180} decoding="async"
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
    </button>
  );
});
