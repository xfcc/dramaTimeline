import { siteOrigin } from "../../../shared/urls.mjs";
import { notFound } from "next/navigation";
import { Timeline } from "@/components/Timeline/Timeline";
import { getSite } from "@/lib/site";
import { Directory } from "@/components/Directory";

export const dynamicParams = false;
type Props = { params: Promise<{ path: string[] }> };

export async function generateStaticParams() {
  const { routes } = await getSite();
  return Array.from(routes.keys(), path => ({ path: path.slice(1, -1).split("/") }));
}

export default async function Page({ params }: Props) {
  const site = await getSite();
  const route = site.routes.get("/" + (await params).path.join("/") + "/");
  if (!route) notFound();
  const { kind, id } = route;
  if (kind === "dynasty" || (!id && kind === "drama")) {
    return <Directory site={site} route={route} />;
  }
  const periods = site.periods.map(r => r.dynasty.id);
  if (!id) {
    const people = kind === "person";
    return <main><Timeline origin={siteOrigin()} periods={periods} rows={site.rows} mode={people ? "people" : "events"}
      seed={{ people: people ? site.people : null, events: people ? null : site.events }} /></main>;
  }
  const drama = site.dramas.find(d => d.id === id);
  const rows = kind === "drama" && drama ? [{ dynasty: site.people.eras.get(drama.dynasty_id)!, dramas: [drama] }] : [];
  return <main><Timeline origin={siteOrigin()} periods={periods} rows={rows} entry={{ kind, id }} seed={site.seed(kind, id)} /></main>;
}
