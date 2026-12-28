import { eventYear, type EventIndex } from "@/lib/events";
import { displayName, lifeSpan, type PeopleIndex } from "@/lib/people";

export type Filters = { query: string; era: string; all: boolean };
type Props = {
  filters: Filters;
  change: (filters: Filters) => void;
  open: (id: string, trigger: HTMLButtonElement) => void;
};

export function EventList({ index, ...props }: Props & { index: EventIndex }) {
  const term = props.filters.query.trim().replace(/^公元/, "").replace(/^-/, "前");
  const year = /^(前?\d+)年?$/.exec(term);
  const items = index.events.map((e) => ({
    id: e.id,
    title: e.title,
    era: e.dynasty_id,
    date: eventYear(e.year),
    count: index.byEvent.get(e.id)?.length ?? 0,
    match: year ? eventYear(e.year) === year[1] + "年" : e.title.includes(term),
  }));
  return (
    <HistoryList
      {...props}
      items={items}
      index={index}
      source={index.origin.url}
      label="历史事件"
      placeholder="搜索事件或年份"
    />
  );
}

export function PeopleList({ index, ...props }: Props & { index: PeopleIndex }) {
  const normalize = (s: string) => s.toLowerCase().replace(/[·\s]/g, "");
  const term = normalize(props.filters.query);
  const items = index.people.map((p) => ({
    id: p.key,
    title: displayName(p),
    era: p.dynasty_id,
    date: lifeSpan(p),
    count: index.byPerson.get(p.key)?.length ?? 0,
    match: index.names.get(p.key)!.some((name) => normalize(name).includes(term)),
  }));
  return (
    <HistoryList
      {...props}
      items={items}
      index={index}
      source={index.origin.core.url}
      label="历史人物"
      placeholder="姓名、别名或称号"
    />
  );
}

function HistoryList({
  items,
  index,
  filters,
  change,
  open,
  label,
  placeholder,
  source,
}: Props & {
  items: { id: string; title: string; date: string; era: string; count: number; match: boolean }[];
  index: PeopleIndex | EventIndex;
  label: string;
  placeholder: string;
  source: string;
}) {
  const { query, era, all } = filters;
  const { origin, license } = index;
  const events = label === "历史事件";
  const total = items.length;
  const linked = items.filter((row) => row.count).length;
  const matches = items.filter((row) => (all || row.count) && (!era || row.era === era) && row.match);
  const periods = Array.from(index.eras.values()).filter((d) => items.some((row) => row.era === d.id));
  return (
    <>
      <div className="sticky top-0 z-20 mb-6 space-y-2 border-b border-white/10 bg-[var(--bg-primary)] py-3 text-sm">
        <div className="flex gap-2">
          <input
            type="search"
            aria-label={"搜索" + label}
            placeholder={placeholder}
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
        <div className="flex flex-wrap gap-1" role="group" aria-label={label + "范围"}>
          <button
            className="event-filter"
            aria-pressed={!all}
            onClick={() => change({ ...filters, all: false })}
          >
            有相关剧集 {linked}
          </button>
          <button
            className="event-filter"
            aria-pressed={all}
            onClick={() => change({ ...filters, all: true })}
          >
            全部{label} {total}
          </button>
        </div>
      </div>
      <div role="status" className="sr-only">
        {matches.length} {label === "历史事件" ? "个" : "位"}
        {label}
      </div>
      {!matches.length && (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">
          <p>没有符合条件的{label}</p>
          {!all && (
            <button className="event-action" onClick={() => change({ ...filters, all: true })}>
              在全部{label}中查找
            </button>
          )}
          <button className="event-action" onClick={() => change({ query: "", era: "", all })}>
            清除搜索和时期
          </button>
        </div>
      )}
      <div className="relative ml-2 border-l border-[#c9a96e]/40">
        {periods.map((d) => {
          const rows = matches.filter((e) => e.era === d.id);
          if (!rows.length) return null;
          return (
            <section key={d.id} className="relative grid gap-3 pb-9 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
              <span
                className="absolute top-2 -left-2 size-4 rounded-full border border-[#c9a96e]"
                style={{ backgroundColor: d.color }}
              />
              <h2 className="self-start font-serif text-xl md:sticky md:top-32">{d.name}</h2>
              <div>
                {rows.map((row) => (
                  <button
                    key={row.id}
                    data-event-id={events ? row.id : undefined}
                    data-person-id={events ? undefined : row.id}
                    className="history-row"
                    onClick={(ev) => open(row.id, ev.currentTarget)}
                  >
                    {events ? (
                      <>
                        <span className="history-year">{row.date}</span>
                        <span className="flex-1">{row.title}</span>
                      </>
                    ) : (
                      <span className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-5">
                        <span className="font-serif text-lg">{row.title}</span>
                        <span className="text-sm text-[var(--timeline-gold)]">{row.date}</span>
                      </span>
                    )}
                    <span className="text-xs text-[var(--fg-muted)]">
                      {row.count ? row.count + " 部剧" : "暂无剧集"}
                    </span>
                    <span aria-hidden>›</span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <details className="text-xs leading-6 text-[var(--fg-muted)]">
        <summary>
          {events ? "事件" : "人物"}来源与许可 · {origin.name} · {origin.license}
        </summary>
        <a className="underline" href={source} target="_blank" rel="noreferrer">
          {origin.copyright} ↗
        </a>
        <p>{origin.changes}</p>
        <pre className="whitespace-pre-wrap break-words">{license}</pre>
      </details>
    </>
  );
}
