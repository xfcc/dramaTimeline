import type { MetadataRoute } from "next";
import { siteOrigin } from "../../shared/urls.mjs";
import { getSite } from "@/lib/site";

export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { routes } = await getSite();
  return ["/", ...routes.keys()].map(path => ({ url: siteOrigin() + path }));
}
