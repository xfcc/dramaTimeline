import eventSlugs from "../../data/event-slugs.json" with { type: "json" };

export const directories = { drama: "dramas", person: "people", event: "events", dynasty: "dynasties" };

export function publicPath(kind, id) {
  const base = "/" + directories[kind] + "/";
  if (id === undefined) return base;
  const slug = kind === "event" ? eventSlugs[id] :
    id.replace(/([a-z])([A-Z])/g, "$1-$2").replaceAll("_", "-").toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? "")) throw Error("缺少有效公开路径 " + id);
  return base + slug + "/";
}

export function publishedRows(rows, people, events) {
  const eras = new Set([...people, ...events].map(x => x.dynasty_id));
  return rows.filter(row => row.dramas.length || eras.has(row.dynasty.id));
}

export function siteOrigin(value = process.env.SITE_URL || "https://dramatimeline.vercel.app") {
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol) || url.href !== url.origin + "/") throw Error("SITE_URL 必须是网站根地址");
  return url.origin;
}
