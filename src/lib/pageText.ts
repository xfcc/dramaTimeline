import type { Drama } from "@/types";
import { displayName, lifeSpan, type PeopleIndex } from "./people";
import { episodes, eventYear, type EventIndex } from "./events";
import { years } from "../../shared/timeline.mjs";

export const directoriesText = {
  timeline: ["华夏剧典｜按历史时间顺序看中国电视剧", "沿朝代时间轴浏览华语历史剧，比较故事年代和相关政权，按历史人物、事件查找剧集与代表集数。"],
  events: ["历史事件与电视剧集数对照｜华夏剧典", "按历史时期、事件名或年份查询相关电视剧，查看不同版本的剧情、代表集数和资料出处。"],
  people: ["历史人物与相关电视剧｜华夏剧典", "按朝代浏览历史人物，使用姓名、别名或称号查找相关剧集，比较人物在不同作品中的戏份。"],
  dramas: ["历史电视剧目录｜按首播年份查剧｜华夏剧典", "按首播年份查找华语历史剧，区分同名作品的不同版本，查看故事所处时代和总集数。"],
  dynasties: ["历史时期目录｜各朝代电视剧、人物与事件｜华夏剧典", "按历史时期浏览剧集、人物和事件，查看各时期的起止年份与收录数量。"],
};
export function dramaText(d: Drama) {
  const span = years(d.story_start_year, d.story_end_year, d.time_basis, d.story_period);
  return [
    `《${d.title}》${d.release_year}年版的历史背景与故事年代｜华夏剧典`,
    `${d.release_year}年版《${d.title}》共${d.episode_count}集，故事年代为${span}。${d.historical_anchor.replace(/。$/, "")}。`,
  ];
}
export function personText(index: PeopleIndex, id: string) {
  const p = index.byId.get(id)!;
  const rows = index.byPerson.get(id)!;
  const titles = rows.slice(0, 3).map(r => `《${r.drama.title}》`).join("、");
  return [
    `${displayName(p)}相关电视剧与剧中角色｜华夏剧典`,
    `${displayName(p)}（${lifeSpan(p)}）。收录${rows.length}部相关电视剧，包括${titles}。查看人物生平、剧中称呼与出场依据。`,
  ];
}
export function eventText(index: EventIndex, id: string) {
  const e = index.byId.get(id)!;
  const rows = index.byEvent.get(id)!;
  const numbered = rows.filter(r => r.link.episodes.length);
  const examples = (numbered.length ? numbered : rows).slice(0, 3).map(({ drama, link }) =>
    `${drama.release_year}年版《${drama.title}》${episodes(link)}`).join("、");
  return [
    `${e.title}（${eventYear(e.year)}）相关电视剧${numbered.length ? "与对应集数" : "与剧情"}｜华夏剧典`,
    `${e.title}，编年记录为${eventYear(e.year)}。共${rows.length}部相关电视剧。${numbered.length ? "代表集数见" : "相关作品包括"}${examples}。`,
  ];
}
