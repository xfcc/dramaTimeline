import type { Drama } from "@/types";

export function TextPoster({ drama }: { drama: Drama }) {
  return (
    <div aria-hidden="true" className="h-full bg-linear-to-br from-[#35433f] to-[#151f21] p-[6%] text-center text-[var(--timeline-gold)] [container-type:inline-size]">
      <div className="flex h-full flex-col items-center justify-center gap-[10cqw] border border-current/40">
        <span className="max-w-[5em] text-balance font-serif font-semibold text-[16cqw] leading-snug">
          {drama.title}
        </span>
        <span className="border-t border-current/40 pt-[5cqw] text-[10cqw] tracking-widest">
          {drama.release_year} 首播
        </span>
      </div>
    </div>
  );
}
