"use client";

import { useLayoutEffect, useRef } from "react";
import { years } from "../../../shared/timeline.mjs";
import Image from "next/image";
import { TextPoster } from "@/components/TextPoster";

import { DramaPeople, PersonDetails } from "./PersonDetails";
import type { PeopleIndex } from "@/lib/people";
import { DramaEvents, EventDetails } from "./EventDetails";
import type { EventIndex, HistoricEvent } from "@/lib/events";
import type { Drama } from "@/types";

function formatRatingCount(count: number | null) {
  if (count == null) return null;
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万人`;
  return `${count}人`;
}

function categoryLabel(category: Drama["category"]) {
  return category === "serious" ? "严肃正剧" : "史事演义";
}

export type Reading = { scroll: number; expanded: boolean; peopleExpanded: boolean; original: boolean };
export function DetailDrawer({
  drama,
  event,
  people,
  personId,
  peopleLoading,
  index,
  loading,
  trigger,
  onClose,
  onBack,
  navigate,
  reading,
  depth,
}: {
  drama?: Drama;
  event?: HistoricEvent;
  people: PeopleIndex | null;
  personId?: string;
  peopleLoading: React.ReactNode;
  index: EventIndex | null;
  loading: React.ReactNode;
  trigger: HTMLButtonElement | null;
  onClose: () => void;
  onBack: () => void;
  navigate: (kind: "drama" | "event" | "person", id: string, position: Reading) => void;
  reading: Reading;
  depth: number;
}) {
  const person = personId ? people?.byId.get(personId) : undefined;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  function visit(kind: "drama" | "event" | "person", id: string) {
    const panel = scrollRef.current!;
    navigate(kind, id, {
      scroll: panel.scrollTop,
      expanded: !!panel.querySelector('[aria-controls="drama-events"][aria-expanded="true"]'),
      peopleExpanded: !!panel.querySelector('[aria-controls="drama-people"][aria-expanded="true"]'),
      original: !!panel.querySelector("details[open]"),
    });
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [trigger]);

  useLayoutEffect(() => {
    const panel = scrollRef.current;
    if (!panel) return;
    closeRef.current?.focus({ preventScroll: true });
    panel.scrollTop = reading.scroll;
  }, [depth, reading, person, event]);

  return (
    <dialog
      ref={dialogRef}
      className="detail-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[480px] flex-col border-l border-white/10 bg-[color:var(--bg-primary)] text-[color:var(--fg-primary)] shadow-[-8px_0_32px_rgba(0,0,0,0.4)] open:flex backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
      aria-label={
        drama
          ? "剧集详情：" + drama.title
          : personId
            ? "人物详情：" + (person?.zh ?? "")
            : "事件详情：" + (event?.title ?? "")
      }
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>("button, a[href], summary"),
        ).filter((el) => el.getClientRects().length);
        const edge = event.shiftKey ? controls[controls.length - 1] : controls[0];
        const next = event.shiftKey ? controls[0] : controls[controls.length - 1];
        if (document.activeElement === next) {
          event.preventDefault();
          edge?.focus();
        }
      }}
    >
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain scroll-pt-20"
      >
        {/* Close button */}
        <div className="sticky top-0 z-10 flex shrink-0 justify-end border-b border-white/8 bg-[color:var(--bg-primary)]/90 p-3 backdrop-blur-sm">
          {depth > 1 && (
            <button className="mr-auto px-2 text-sm text-[var(--timeline-gold)]" onClick={onBack}>
              ‹ 返回
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-lg text-[color:var(--fg-muted)] hover:bg-white/10 hover:text-[color:var(--fg-primary)] focus-visible:outline-2 focus-visible:outline-[color:var(--timeline-gold)]"
            aria-label="关闭"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6">
          {drama ? (
            <DramaDetails drama={drama}>
              {people ? (
                <DramaPeople
                  index={people}
                  id={drama.id}
                  key={"people-" + depth}
                  initial={reading.peopleExpanded}
                  open={(id) => visit("person", id)}
                />
              ) : (
                peopleLoading
              )}
              {index ? (
                <DramaEvents
                  index={index}
                  id={drama.id}
                  key={depth}
                  initial={reading.expanded}
                  open={(id) => visit("event", id)}
                />
              ) : (
                loading
              )}
            </DramaDetails>
          ) : personId ? (
            people && person ? (
              <PersonDetails
                index={people}
                key={depth}
                person={person}
                initial={reading.original}
                open={(id) => visit("drama", id)}
              />
            ) : (
              peopleLoading
            )
          ) : index && event ? (
            <EventDetails
              index={index}
              key={depth}
              initial={reading.original}
              event={event}
              open={(id) => visit("drama", id)}
            />
          ) : (
            loading
          )}
        </div>
      </div>
    </dialog>
  );
}

function DramaDetails({ drama, children }: { drama: Drama; children: React.ReactNode }) {
  const platforms = drama.platforms.filter((platform) => platform.url.trim());
  const ratingText = drama.douban_rating == null ? "暂无评分" : drama.douban_rating.toFixed(1);
  const count = drama.rating_date && drama.rating_source && formatRatingCount(drama.douban_rating_count);

  return (
    <>
      {/* Title */}
      <h2 className="font-[family-name:var(--font-noto-serif)] text-2xl font-semibold tracking-wide text-[color:var(--fg-primary)]">
        {drama.title}
      </h2>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-[color:var(--fg-muted)]">
        <span>
          {drama.episode_count}集 · {drama.release_year}年
        </span>
        <span className="text-white/40">·</span>
        <span
          className="rounded-md border border-white/15 px-2 py-0.5 text-xs text-[color:var(--timeline-gold)]"
          aria-label="分类"
        >
          {categoryLabel(drama.category)}
        </span>
      </div>

      {/* Historical anchor */}
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
          时间锚点
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--fg-primary)]">
          {drama.historical_anchor}
        </p>
      </div>

      {/* Core tension */}
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
          核心张力
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--fg-primary)]">{drama.core_tension}</p>
      </div>

      {/* Main setting */}
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
          主线所在时段
        </div>
        <p className="mt-1.5 text-sm text-[color:var(--fg-primary)]">
          {drama.mainEra}
          {drama.main_period && ` · ${drama.main_period}`}
        </p>
      </div>

      <div>
        <div className="text-[11px] font-medium tracking-wider text-[color:var(--fg-muted)]">相关政权</div>
        <p className="mt-1.5 text-sm">{drama.polities.join("、")}</p>
      </div>

      {/* Timeline span */}
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
          故事跨度
        </div>
        <p className="mt-1.5 text-sm text-[color:var(--fg-primary)]">
          {years(drama.story_start_year, drama.story_end_year, drama.time_basis, drama.story_period)}
        </p>
      </div>

      {drama.periods.length > 0 && drama.periods.join() !== drama.mainEra && (
        <p className="text-sm text-[var(--fg-muted)]">与剧情年代重叠的时段 · {drama.periods.join("、")}</p>
      )}
      {children}
      {drama.sources && (
        <div className="flex flex-wrap gap-3 text-sm">
          {drama.sources.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="underline">
              {i + 1}. {new URL(url).hostname.replace(/^www\./, "")}
            </a>
          ))}
        </div>
      )}
      {/* Rating block */}
      <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
        <div className="text-[11px] uppercase tracking-wider text-[color:var(--fg-muted)]">
          豆瓣 · 评分快照
        </div>
        <div className="mt-1 text-lg font-medium text-[color:var(--fg-primary)]">
          {ratingText}
          {count && "（" + count + "）"}
          {drama.rating_source && drama.rating_date && (
            <a className="ml-2 text-xs underline" href={drama.rating_source} target="_blank" rel="noreferrer">
              豆瓣条目 · {drama.rating_date}
            </a>
          )}
        </div>
      </div>

      <div className="h-px bg-white/10" />

      {/* Poster 2:3 */}
      <div className="flex justify-center">
        <div
          className="relative max-w-full overflow-hidden rounded-lg bg-white/10"
          style={{
            width: 240,
            aspectRatio: "2/3",
          }}
        >
          {drama.poster_url ? (
            <Image
              src={drama.poster_url}
              alt=""
              width={240}
              height={360}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <TextPoster drama={drama} />
          )}
        </div>
      </div>

      {/* Platforms */}
      {platforms.length === 0 ? (
        <p className="text-sm text-[color:var(--fg-muted)]">在哪看 · 暂无已核实入口</p>
      ) : (
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
            在哪看 · 播放受地区、会员和版权限制
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {platforms.map((p) => (
              <a
                key={`${p.name}-${p.url}`}
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="max-w-full rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm break-words text-[color:var(--fg-primary)] hover:bg-white/10"
              >
                {p.name} ↗
                <span className="ml-2 text-xs text-[color:var(--fg-muted)]">{p.checked_at} 核对</span>
                {p.note && <span className="block text-xs leading-5">{p.note}</span>}
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
