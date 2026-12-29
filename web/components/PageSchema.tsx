import type { Route } from "@/lib/site";
import { publicPath } from "@/lib/urls.mjs";

const labels = { drama: "剧集目录", dynasty: "历史时期", person: "历史人物", event: "历史事件" };

export function PageSchema({ origin, route, text: [title, description], entity, items }: {
  origin: string;
  route?: Route;
  text: string[];
  entity?: Record<string, unknown>;
  items?: string[];
}) {
  const url = origin + (route ? publicPath(route.kind, route.id) : "/");
  const home = origin + "/";
  const crumbs = [["华夏剧典", home]];
  if (route) {
    crumbs.push([labels[route.kind], origin + publicPath(route.kind)]);
    if (route.id) crumbs.push([String(entity?.name ?? title.split("｜")[0]), url]);
  }
  const poster = typeof entity?.image === "string" ? entity.image : undefined;
  const image = poster || origin + "/share.png?v=moon";
  const imageAlt = poster ? entity?.name + "海报" : "华夏剧典｜沿着历史，找到下一部剧。明月下的江面与朝代时间轴";
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": home + "#website", name: "华夏剧典", url: home, inLanguage: "zh-CN" },
      {
        "@type": entity ? "WebPage" : "CollectionPage", "@id": url + "#page",
        name: title, url, description, inLanguage: "zh-CN", isPartOf: { "@id": home + "#website" },
        mainEntity: entity ? { ...entity, url, "@id": url + "#entity" } : items && {
          "@type": "ItemList", numberOfItems: items.length,
          itemListElement: items.map((path, i) => ({ "@type": "ListItem", position: i + 1, url: origin + path })),
        },
        breadcrumb: route && {
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
        },
      },
    ],
  };
  // React hoists these tags into <head> for both static HTML and client navigation.
  return <>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={url} />
    <meta property="og:url" content={url} />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:site_name" content="华夏剧典" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={image} />
    <meta property="og:image:alt" content={imageAlt} />
    {!poster && <meta property="og:image:width" content="1200" />}
    {!poster && <meta property="og:image:height" content="630" />}
    <meta name="twitter:card" content={poster ? "summary" : "summary_large_image"} />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={image} />
    <meta name="twitter:image:alt" content={imageAlt} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(graph).replaceAll("<", "\\u003c"),
  }} />
  </>;
}
