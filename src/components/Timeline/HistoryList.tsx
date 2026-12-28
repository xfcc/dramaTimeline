import { publicPath } from "../../../shared/urls.mjs";
import { EntryLink } from "../EntryLink";
import { eventYear, type EventIndex } from "@/lib/events";
import { displayName, lifeSpan, type PeopleIndex } from "@/lib/people";

export type Filters = { query: string; era: string };
type Props = {
  filters: Filters;
  change: (filters: Filters) => void;
  open: (id: string, trigger: HTMLAnchorElement) => void;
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
  const { query, era } = filters;
  const { origin, license } = index;
  const events = label === "历史事件";
  const linked = items.filter(row => row.count > 0);
  const periods = Array.from(index.eras.values()).filter(d => linked.some(row => row.era === d.id));
  const period = periods.some(d => d.id === era) ? era : "";
  const matches = linked.filter(row => (!period || row.era === period) && row.match);
  return (
    <>
      <div className="catalog-tools text-sm">
        <div className="flex flex-1 gap-2">
          <input
            type="search"
            aria-label={"搜索" + label}
            placeholder={placeholder}
            className="event-field min-w-0 flex-1 placeholder:text-[var(--fg-muted)]"
            value={query}
            onChange={(e) => change({ ...filters, query: e.target.value })}
          />
          <select
            aria-label="历史时期"
            className="event-field max-w-[43%] sm:w-52"
            value={period}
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
        <p role="status" className="text-[var(--fg-muted)] tabular-nums">
          {matches.length} {events ? "个历史事件" : "位历史人物"}有相关剧集
        </p>
      </div>
      {!matches.length && (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">
          <p>未找到有关联剧集的{label}</p>
          <button className="event-action" onClick={() => change({ query: "", era: "" })}>
            清除搜索和时期
          </button>
        </div>
      )}
      <div className="catalog-list relative ml-2 border-l border-[#c9a96e]/40">
        {periods.map((d) => {
          const rows = matches.filter((e) => e.era === d.id);
          if (!rows.length) return null;
          return (
            <section key={d.id} className="relative grid gap-3 pb-9 pl-5 md:grid-cols-[12rem_1fr] md:pl-10">
              <span
                className="era-marker"
                style={{ backgroundColor: d.color }}
              />
              <h2 className="self-start era-title md:sticky md:top-24"><a href={publicPath("dynasty", d.id)}>{d.name}</a></h2>
              <div>
                {rows.map((row) => (
                  <EntryLink kind={events ? "event" : "person"} entryId={row.id}
                    key={row.id}
                    data-event-id={events ? row.id : undefined}
                    data-person-id={events ? undefined : row.id}
                    className="history-row"
                    onClick={(ev) => open(row.id, ev.currentTarget)}
                  >
                    {events ? (
                      <>
                        <span className="history-year">{row.date}</span>
                        <span className="flex-1 item-title">{row.title}</span>
                      </>
                    ) : (
                      <span className="flex flex-1 flex-col gap-1 md:grid md:grid-cols-2 md:items-baseline md:gap-5">
                        <span className="item-title">{row.title}</span>
                        <span className="text-sm text-[var(--timeline-gold)]">{row.date}</span>
                      </span>
                    )}
                    <span className="text-xs text-[var(--fg-muted)]">
                      {row.count} 部剧
                    </span>
                    <span aria-hidden>›</span>
                  </EntryLink>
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
