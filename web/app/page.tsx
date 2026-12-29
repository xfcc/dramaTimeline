import { siteOrigin } from "@/lib/urls.mjs";
import { Timeline } from "@/components/Timeline/Timeline";
import { getSite } from "@/lib/site";


export default async function Home() {
  const { rows, periods } = await getSite();

  return (
    <main className="min-h-screen w-full">
      <Timeline origin={siteOrigin()} periods={periods.map(r => r.dynasty.id)} rows={rows} />
    </main>
  );
}
