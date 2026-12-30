import { z } from "zod";

const year = z.number().int().refine(n => n !== 0, "没有公元 0 年");
const link = z.url({ protocol: /^https?$/ });
const text = z.string().min(1).refine(value => value === value.trim(), "请删除首尾空白");
const checkedDate = z.iso.date().refine(value =>
  value <= new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10),
  "核对日期不能晚于今天（北京时间）");

export const dynastySchema = z
  .strictObject({
    id: z
      .string()
      .min(1, "ID 不能为空")
      .regex(/^[a-zA-Z][a-zA-Z0-9]*$/, "ID 只能包含字母和数字，且以字母开头"),
    name: text,
    start_year: year.nullable(),
    end_year: year.nullable(),
    display_order: z.number().int().min(0, "排序值不能为负数"),
    context: text.optional(),
    color: z.string().regex(/^var\(--dyn-[a-zA-Z0-9]+\)$/),
  })
  .refine(d => d.id !== "fictional", "不收录完全架空的作品")
  .refine((d) => d.id === "unassigned"
    ? d.start_year === null && d.end_year === null
    : d.start_year !== null && (d.end_year === null ? d.id === "prc" : d.start_year < d.end_year), {
    message: "起始年份必须小于结束年份",
    path: ["end_year"],
  });

const platforms = new Map([
  ["www.iqiyi.com", ["爱奇艺", /^\/(a|v)_[\w-]+\.html$/]],
  ["www.iq.com", ["爱奇艺国际版", /^\/(album|play)\/.+/]],
  ["www.le.com", ["乐视视频", /^\/ptv\/vplay\/\d+\.html$/]],
  ["hongguoduanju.com", ["红果短剧", /^\/detail$/]],
  ["wetv.vip", ["WeTV", /^\/zh-cn\/play\/[a-z0-9]+$/]],
  ["v.qq.com", ["腾讯视频", /^\/x\/(cover|page)\/.+\.html$/]],
  ["v.youku.com", ["优酷", /^\/v_show\/id_.+/]],
  ["tv.cctv.com", ["央视网", /^\/(?:\d{4}\/\d{2}\/\d{2}\/VID.+\.shtml|v\/vd\/VIDA\d+\.html)$/]],
  ["www.mgtv.com", ["芒果TV", /^\/(h|b)\/.+\.html$/]],
  ["m.yangshipin.cn", ["央视频", /^\/video$/]],
  ["w.yangshipin.cn", ["央视频", /^\/video$/]],
  ["www.bilibili.com", ["哔哩哔哩", /^\/(bangumi\/play|video)\/.+/]],
  ["www.youtube.com", ["YouTube", /^\/(watch|playlist)$/]],
]);

export const platformSchema = z.strictObject({
  name: text,
  url: z.url({ protocol: /^https$/ }),
  checked_at: checkedDate,
  note: text.optional(),
}).refine(p => {
  if (!URL.canParse(p.url)) return false;
  const u = new URL(p.url);
  const provider = platforms.get(u.hostname);
  if (!provider || provider[0] !== p.name || !provider[1].test(u.pathname)
    || u.username || u.password || u.port || p.url !== p.url.trim()) return false;
  if (p.name === "红果短剧") return /^\d+$/.test(u.searchParams.get("series_id") ?? "");
  if (p.name === "央视频") return !!u.searchParams.get("vid");
  if (p.name === "YouTube") return !!u.searchParams.get(u.pathname === "/watch" ? "v" : "list");
  return true;
}, { path: ["url"], message: "请核对平台名称和剧集链接域名" });

export const dramaSchema = z
  .strictObject({
    id: z
      .string()
      .min(1, "ID 不能为空")
      .regex(/^[a-zA-Z][a-zA-Z0-9]*$/, "ID 只能包含字母和数字，且以字母开头"),
    title: text,
    category: z.enum(["serious", "romance"]),
    douban_rating: z.number().finite().min(0).max(10).nullable(),
    douban_rating_count: z.number().int().min(0).nullable(),
    episode_count: z.number().int().min(1, "集数必须大于 0"),
    release_year: z.number().int().positive(),
    time_basis: z.enum(["recorded", "approximate", "unknown"]),
    story_period: text.optional(),
    main_period: text.optional(),
    display_order: z.number().int().nonnegative().optional(),
    sources: z.array(link).min(1, "至少提供一条剧情来源"),
    rating_source: z.string().regex(/^https:\/\/movie\.douban\.com\/subject\/[1-9]\d*\/$/, "请填写豆瓣剧集条目链接").optional(),
    rating_date: checkedDate.optional(),
    poster_source: link.optional(),
    story_start_year: year.nullable(),
    story_end_year: year.nullable(),
    dynasty_id: text,
    polities: z.array(text).refine(names => new Set(names).size === names.length, "相关政权重复"),
    historical_anchor: text,
    core_tension: text,
    poster_url: z.string().regex(/^\/posters\/medium\/[A-Za-z0-9]+\.webp$/).nullable(),
    platforms: z.array(platformSchema).refine(
      list => new Set(list.map(p => p.url)).size === list.length, "播放链接重复"
    ),
  })
  .refine(d => !d.story_period || d.time_basis === "unknown", "仅在起止年份待考时填写时期")
  .refine(d => d.douban_rating === null
    ? d.douban_rating_count === null && !d.rating_source && !d.rating_date
    : Boolean(d.rating_source && d.rating_date), {
    message: "有评分时须附豆瓣条目和采集日期，暂无评分时请清空评分相关字段",
    path: ["douban_rating"],
  })
  .refine(d => !d.poster_url || d.poster_url === "/posters/medium/" + d.id + ".webp", "海报文件名与 ID 不一致")
  .refine((d) => {
    if (d.time_basis === "unknown")
      return d.story_start_year === null && d.story_end_year === null;
    return d.story_start_year !== null && d.story_end_year !== null && d.story_start_year <= d.story_end_year;
  }, {
    message: "请检查年代依据与起止年份，待考的年份应为 null",
    path: ["story_end_year"],
  });

const dynastiesFileSchema = z.array(dynastySchema).min(1);
const dramasFileSchema = z.array(dramaSchema).min(1);

/** @param {unknown} dynasties @param {unknown} dramas */
export function validateContent(dynasties, dramas) {
  const dynResult = dynastiesFileSchema.safeParse(dynasties);
  const dramResult = dramasFileSchema.safeParse(dramas);
  const errors = [];
  for (const [filename, result] of [["dynasties.json", dynResult], ["dramas.json", dramResult]]) {
    if (!result.success) {
      for (const issue of result.error.issues) {
        const index = issue.path[0];
        const title = filename === "dramas.json" && Array.isArray(dramas) && typeof index === "number"
          ? dramas[index]?.title : null;
        errors.push(filename + " " + issue.path.join(".") + (typeof title === "string" ? "「" + title + "」" : "") + "：" + issue.message);
      }
    }
  }
  if (!dynResult.success || !dramResult.success) return errors.join("\n");
  const byId = new Map();
  for (const dynasty of dynResult.data) {
    if (byId.has(dynasty.id)) return `dynasties.json：重复 ID ${dynasty.id}`;
    byId.set(dynasty.id, dynasty);
  }
  const timeline = dynResult.data.filter(d => d.start_year !== null)
    .sort((a, b) => a.display_order - b.display_order);
  for (let i = 1; i < timeline.length; i++) {
    const prev = timeline[i - 1], next = timeline[i];
    if (prev.display_order === next.display_order || prev.end_year === null ||
        next.start_year < prev.end_year || next.start_year > prev.end_year + 1)
      return `dynasties.json：请检查主时间轴的顺序与分界 ${prev.name}、${next.name}`;
  }
  const dramaIds = new Set();
  const subjects = new Map();
  for (const drama of dramResult.data) {
    if (dramaIds.has(drama.id)) return `dramas.json：重复 ID ${drama.id}`;
    dramaIds.add(drama.id);
    if (drama.rating_source) {
      const other = subjects.get(drama.rating_source);
      if (other) return `dramas.json：剧集「${other}」和「${drama.title}」使用了同一豆瓣条目`;
      subjects.set(drama.rating_source, drama.title);
    }
    if (!byId.has(drama.dynasty_id)) {
      return `dramas.json：剧集「${drama.title}」的 dynasty_id「${drama.dynasty_id}」不存在`;
    }
    const era = byId.get(drama.dynasty_id);
    if (era.start_year == null) continue;
    if (!drama.polities.length) return `dramas.json：剧集「${drama.title}」缺少相关政权`;
    if (drama.display_order == null) return `dramas.json：剧集「${drama.title}」缺少主线排序 display_order`;
    if (drama.story_start_year != null &&
        (drama.story_end_year < era.start_year ||
         (era.end_year != null && drama.story_start_year > era.end_year))) {
      return `dramas.json：剧集「${drama.title}」剧情年代与所属时段「${era.name}」没有交集`;
    }
  }
  return null;
}
