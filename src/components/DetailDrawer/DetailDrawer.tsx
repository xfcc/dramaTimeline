"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";

import type { Drama, Dynasty } from "@/types";

function formatRatingCount(count: number | null) {
  if (count == null) return null;
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万人`;
  return `${count}人`;
}

function formatYear(year: number) {
  if (year < 0) return `前${Math.abs(year)}年`;
  return `${year}年`;
}

function categoryLabel(category: Drama["category"]) {
  return category === "serious" ? "严肃正剧" : "史事演义";
}

export function DetailDrawer({
  drama,
  dynasties,
  trigger,
  onClose,
}: {
  drama: Drama;
  dynasties: Dynasty[];
  trigger: HTMLButtonElement;
  onClose: () => void;
}) {
  const dynastyMap = new Map<string, string>(
    dynasties.map((d) => [d.id, d.name]),
  );
  const dynastyName = dynastyMap.get(drama.dynasty_id) ?? "";

  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const platforms = drama.platforms.filter((platform) => platform.url.trim());

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  const ratingText =
    drama.douban_rating == null
      ? "暂无评分"
      : `${drama.douban_rating.toFixed(1)}（${formatRatingCount(drama.douban_rating_count) ?? "—"}）`;

  return (
      <dialog
        ref={dialogRef}
        className="detail-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[480px] flex-col border-l border-white/10 bg-[color:var(--bg-primary)] text-[color:var(--fg-primary)] shadow-[-8px_0_32px_rgba(0,0,0,0.4)] open:flex backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
        aria-label={`剧集详情：${drama.title}`}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href]");
          const edge = event.shiftKey ? controls[controls.length - 1] : controls[0];
          const next = event.shiftKey ? controls[0] : controls[controls.length - 1];
          if (document.activeElement === next) {
            event.preventDefault();
            edge?.focus();
          }
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain scroll-pt-20">
          {/* Close button */}
          <div className="sticky top-0 z-10 flex justify-end border-b border-white/8 bg-[color:var(--bg-primary)]/90 p-3 backdrop-blur-sm">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="grid size-11 place-items-center rounded-lg text-[color:var(--fg-muted)] hover:bg-white/10 hover:text-[color:var(--fg-primary)] focus-visible:outline-2 focus-visible:outline-[color:var(--timeline-gold)]"
              aria-label="关闭"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex flex-col gap-6 p-6">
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
                  <div className="flex h-full w-full items-center justify-center text-[color:var(--fg-muted)]/40">
                    <svg
                      className="h-16 w-16"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.2}
                        d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>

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

            {/* Rating block */}
            <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-[color:var(--fg-muted)]">
                豆瓣
              </div>
              <div className="mt-1 text-lg font-medium text-[color:var(--fg-primary)]">
                {ratingText}
              </div>
            </div>

            <div className="h-px bg-white/10" />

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
              <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--fg-primary)]">
                {drama.core_tension}
              </p>
            </div>

            {/* Theme dynasty */}
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
                主题朝代
              </div>
              <p className="mt-1.5 text-sm text-[color:var(--fg-primary)]">
                {dynastyName || "—"}
              </p>
            </div>

            {/* Timeline span */}
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
                剧情年代
              </div>
              <p className="mt-1.5 text-sm text-[color:var(--fg-primary)]">
                {formatYear(drama.story_start_year)} –{" "}
                {formatYear(drama.story_end_year)}
              </p>
            </div>

            {/* Platforms */}
            {platforms.length > 0 && (
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--fg-muted)]">
                  在哪看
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
                      {p.name}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </dialog>
  );
}
