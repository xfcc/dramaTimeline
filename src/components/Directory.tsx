import { PageSchema } from "./PageSchema";
import Link from "next/link";
import type { Site, Route } from "@/lib/site";
import { displayName, lifeSpan } from "@/lib/people";
import { eventYear } from "@/lib/events";
import { eraContents, pageInfo } from "@/lib/pageInfo";
import { publicPath, siteOrigin } from "../../shared/urls.mjs";
import { years } from "../../shared/timeline.mjs";

function List({ title, rows }: { title: string; rows: string[][] }) {
  if (!rows.length) return null;
  return <section className="mt-9">
    <h2 className="era-title">{title}</h2>
    {rows.map(([url, name, info]) => <a key={url} href={url} className="history-row justify-between">
      <span className="item-title">{name}</span>
      <small className="text-right text-[var(--fg-muted)]">{info}</small>
      <span aria-hidden>›</span>
    </a>)}
  </section>;
}

export function Directory({ site, route }: { site: Site; route: Route }) {
  const { kind, id } = route;
  const era = id ? eraContents(site, id) : null;
  const index = site.periods.findIndex(row => row.dynasty.id === id);
  const releases = [...site.dramas].sort((a,b) => b.release_year - a.release_year);
  const name = era ? era.dynasty.name : kind === "drama" ? "剧集目录" : "历史时期目录";
  return <main className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-14">
    <PageSchema origin={siteOrigin()} route={route} text={pageInfo(site,route)} items={era ? [
      ...era.dramas.map(d => publicPath("drama",d.id)),
      ...era.people.map(p => publicPath("person",p.key)),
      ...era.events.map(e => publicPath("event",e.id)),
    ] : kind === "drama" ? releases.map(d => publicPath("drama",d.id)) :
      site.periods.map(r => publicPath("dynasty",r.dynasty.id))} />
    <Link prefetch={false} href="/" className="catalog-brand">华夏剧典</Link>
    <nav className="mt-6 flex flex-wrap gap-4 text-[var(--timeline-gold)]">
      <Link prefetch={false} href="/dynasties/">历史时期</Link><Link prefetch={false} href="/dramas/">剧集目录</Link>
      <Link prefetch={false} href="/events/">历史事件</Link><Link prefetch={false} href="/people/">历史人物</Link>
    </nav>
    <h1 className="entry-title mt-8">{name}</h1>
    {era ? <>
      <p className="mt-2 text-[var(--fg-muted)]">{era.dynasty.end_year === null ? era.dynasty.start_year + "年至今" :
        years(era.dynasty.start_year, era.dynasty.end_year, "recorded")} · {era.counts}</p>
      {era.dynasty.context && <p className="era-context mt-2">{era.dynasty.context}</p>}
      <List title="按主要剧情年代看剧" rows={era.dramas.map(d => [
        publicPath("drama", d.id), d.title, [d.category === "serious" ? "正剧" : "演义",
          years(d.story_start_year, d.story_end_year, d.time_basis, d.story_period)].join(" · "),
      ])} />
      <List title="历史人物" rows={era.people.map(p => [publicPath("person", p.key), displayName(p), lifeSpan(p)])} />
      <List title="历史事件" rows={era.events.map(e => [publicPath("event", e.id), e.title, eventYear(e.year)])} />
      <nav className="mt-8 flex justify-between text-[var(--timeline-gold)]">
        {[-1,1].map(offset => {
          const d = site.periods[index + offset]?.dynasty;
          return d && <a key={d.id} href={publicPath("dynasty",d.id)}>
            {offset < 0 ? "‹ " + d.name : d.name + " ›"}
          </a>;
        })}
      </nav>
    </> : kind === "drama" ? Array.from(new Set(releases.map(d => d.release_year)), year =>
      <List key={year} title={year + "年首播"} rows={releases.filter(d => d.release_year === year)
        .map(d => [publicPath("drama",d.id),d.title,d.mainEra + " · " + d.episode_count + "集"])} />) :
      <List title="按年代浏览" rows={site.periods.map(({ dynasty: d }) => [
        publicPath("dynasty",d.id),d.name,(d.end_year ? years(d.start_year,d.end_year,"recorded") :
          d.start_year + "年至今") + " · " + eraContents(site,d.id).counts,
      ])} />}
  </main>;
}
