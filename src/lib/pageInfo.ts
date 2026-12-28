import { directories } from "../../shared/urls.mjs";
import { directoriesText } from "./pageText";
import type { Route, Site } from "./site";

export function eraContents(site: Site, id: string) {
  const row = site.periods.find(r => r.dynasty.id === id)!;
  const people = site.people.people.filter(p => p.dynasty_id === id);
  const events = site.events.events.filter(e => e.dynasty_id === id);
  const counts = [row.dramas.length && row.dramas.length + "部剧", people.length && people.length + "位人物",
    events.length && events.length + "个事件"].filter(Boolean).join("、");
  return { ...row, people, events, counts };
}

export function pageInfo(site: Site, route?: Route) {
  if (!route) return directoriesText.timeline;
  const { kind, id } = route;
  if (!id) return directoriesText[directories[kind] as keyof typeof directoriesText];
  const { dynasty, counts, dramas } = eraContents(site, id);
  return [
    dynasty.name + (dramas.length ? "时期电视剧时间线" : "时期的影视关联") + "｜华夏剧典",
    `${dynasty.name}时期收录${counts}。${dynasty.context ?? ""}按时间查看相关条目及其影视作品。`,
  ];
}
