"use client";

import { activateWithSpace } from "../EntryLink";
import { publicPath } from "../../../shared/urls.mjs";
import { useReveal } from "../useReveal";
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
export function DetailModal({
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
  trigger: HTMLAnchorElement | null;
  onClose: () => void;
  onBack: () => void;
  navigate: (kind: "drama" | "event" | "person", id: string, position: Reading) => void;
  reading: Reading;
  depth: number;
}) {
  const person = personId ? people?.byId.get(personId) : undefined;
  const dialogRef = useReveal<HTMLDialogElement>("entry", [depth, drama?.id, event?.id, personId].join(":"));
  const closeRef = useRef<HTMLAnchorElement>(null);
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
    if (dialog.open) dialog.close();
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [dialogRef, trigger]);

  useLayoutEffect(() => {
    const panel = scrollRef.current;
    if (!panel) return;
    closeRef.current?.focus({ preventScroll: true });
    panel.scrollTop = reading.scroll;
  }, [depth, reading, person, event]);

  return (
    <dialog
      open
      ref={dialogRef}
      className="detail-modal"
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
        className="min-h-0 overflow-y-auto overscroll-contain scroll-pt-20"
      >
        {/* Close button */}
        <div className="modal-bar">
          {depth > 1 && (
            <button className="px-2 text-sm text-[var(--timeline-gold)]" onClick={onBack}>
              ‹ 返回
            </button>
          )}
          <span className="mr-auto text-sm tracking-widest text-[var(--fg-muted)]">
            {drama ? "剧集详情" : personId ? "人物详情" : "事件详情"}
          </span>
          <a
            ref={closeRef}
            href={publicPath(drama ? "drama" : personId ? "person" : "event")}
            role="button"
            onKeyDown={activateWithSpace}
            onClick={event => {
              event.preventDefault();
              onClose();
            }}
            className="grid size-11 place-items-center rounded-lg text-[color:var(--fg-muted)] hover:bg-white/10 hover:text-[color:var(--fg-primary)] focus-visible:outline-2 focus-visible:outline-[color:var(--timeline-gold)]"
            aria-label="关闭"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </a>
        </div>

        <div className="modal-content">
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
      <div className="drama-overview">
        <div className="detail-poster">
          {drama.poster_url ? (
            <Image
              src={drama.poster_url}
              alt={drama.title + "海报"}
              width={240}
              height={360}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <TextPoster drama={drama} />
          )}
        </div>
        <header>
          <h1 className="entry-title">{drama.title}</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--fg-muted)]">
            <span className="text-[var(--timeline-gold)]">{categoryLabel(drama.category)}</span>
            {" · "}{drama.release_year}年 · {drama.episode_count}集
          </p>
        </header>
        <div className="drama-story">
          <h3>时间锚点</h3>
          <p className="history-text">{drama.historical_anchor}</p>
          <h3 className="mt-3">核心张力</h3>
          <p className="narrative">{drama.core_tension}</p>
        </div>
      </div>
      <dl className="drama-facts">
        <dt>主线所在时段</dt>
        <dd><a href={publicPath("dynasty", drama.dynasty_id)}>{drama.mainEra}</a>{drama.main_period && ` · ${drama.main_period}`}</dd>
        <dt>故事跨度</dt>
        <dd>{years(drama.story_start_year, drama.story_end_year, drama.time_basis, drama.story_period)}</dd>
        <dt>相关政权</dt>
        <dd>{drama.polities.join("、")}</dd>
        {drama.periods.length > 0 && drama.periods.join() !== drama.mainEra && (
          <>
            <dt>与剧情年代重叠的时段</dt>
            <dd>{drama.periods.join("、")}</dd>
          </>
        )}
      </dl>
      {children}
      {/* Rating block */}
      <div className="border-t border-white/10 pt-4">
        <div className="text-xs uppercase tracking-wider text-[color:var(--fg-muted)]">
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

      {/* Platforms */}
      {platforms.length === 0 ? (
        <p className="text-sm text-[color:var(--fg-muted)]">在哪看 · 暂无已核实入口</p>
      ) : (
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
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
      {!!drama.sources?.length && (
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="text-[var(--fg-muted)]">参考资料</span>
          {drama.sources.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="underline">
              {i + 1}. {new URL(url).hostname.replace(/^www\./, "")}
            </a>
          ))}
        </div>
      )}
    </>
  );
}
