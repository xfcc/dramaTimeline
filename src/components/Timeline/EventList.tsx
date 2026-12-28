import { eventYear, type EventIndex } from "@/lib/events";

export type Filters = { query: string; era: string; all: boolean };

export function EventList({
  index,
  filters,
  change,
  open,
}: {
  index: EventIndex;
  filters: Filters;
  change: (filters: Filters) => void;
  open: (id: string, trigger: HTMLButtonElement) => void;
}) {
  const { query, era, all } = filters;
  const term = query.trim().replace(/^公元/, "").replace(/^-/, "前");
  const year = /^(前?\d+)年?$/.exec(term);
  const matches = index.events.filter(
    (e) =>
      (all || index.byEvent.has(e.id)) &&
      (!era || e.dynasty_id === era) &&
      (year ? eventYear(e.year) === year[1] + "年" : e.title.includes(term)),
  );
  const periods = Array.from(index.eras.values()).filter((d) =>
    index.events.some((e) => e.dynasty_id === d.id),
  );
  return (
    <>
      <div className="sticky top-0 z-20 mb-6 space-y-2 border-b border-white/10 bg-[var(--bg-primary)] py-3 text-sm">
        <div className="flex gap-2">
          <input
            type="search"
            aria-label="搜索历史事件"
            placeholder="搜索事件或年份"
            className="event-field min-w-0 flex-1"
            value={query}
            onChange={(e) => change({ ...filters, query: e.target.value })}
          />
          <select
            aria-label="历史时期"
            className="event-field max-w-[43%]"
            value={era}
            onChange={(e) => change({ ...filters, era: e.target.value })}
          >
            <option value="">全部时期</option>
            {periods.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="事件范围">
          <button
            className="event-filter"
            aria-pressed={!all}
            onClick={() => change({ ...filters, all: false })}
          >
            有相关剧集 {index.byEvent.size}
          </button>
          <button
            className="event-filter"
            aria-pressed={all}
            onClick={() => change({ ...filters, all: true })}
          >
            全部历史事件 {index.events.length}
          </button>
        </div>
      </div>
      <div role="status" className="sr-only">
        {matches.length} 个历史事件
      </div>
      {!matches.length && (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">
          <p>没有符合条件的历史事件</p>
          {!all && (
            <button className="event-action" onClick={() => change({ ...filters, all: true })}>
              在全部历史事件中查找
            </button>
          )}
          <button className="event-action" onClick={() => change({ query: "", era: "", all })}>
            清除搜索和时期
          </button>
        </div>
      )}
      <div className="relative ml-2 border-l border-[#c9a96e]/40">
        {periods.map((d) => {
          const rows = matches.filter((e) => e.dynasty_id === d.id);
          if (!rows.length) return null;
          return (
            <section key={d.id} className="relative grid gap-3 pb-9 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
              <span
                className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]"
                style={{ backgroundColor: d.color }}
              />
              <h2 className="self-start font-serif text-xl md:sticky md:top-32">{d.name}</h2>
              <div>
                {rows.map((e) => {
                  const count = index.byEvent.get(e.id)?.length ?? 0;
                  return (
                    <button
                      key={e.id}
                      data-event-id={e.id}
                      className="history-row"
                      onClick={(ev) => open(e.id, ev.currentTarget)}
                    >
                      <span className="history-year">{eventYear(e.year)}</span>
                      <span className="flex-1">{e.title}</span>
                      <span className="text-xs text-[var(--fg-muted)]">
                        {count ? count + " 部剧" : "暂无剧集"}
                      </span>
                      <span aria-hidden>›</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <details className="text-xs leading-6 text-[var(--fg-muted)]">
        <summary>
          事件来源与许可 · {index.origin.name} · {index.origin.license}
        </summary>
        <a className="underline" href={index.origin.url} target="_blank" rel="noreferrer">
          {index.origin.copyright} ↗
        </a>
        <p>{index.origin.changes}</p>
        <pre className="whitespace-pre-wrap break-words">{index.license}</pre>
      </details>
    </>
  );
}
