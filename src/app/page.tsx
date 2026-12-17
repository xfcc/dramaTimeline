import { Timeline } from "@/components/Timeline/Timeline";
import { getContent } from "@/lib/data";

export default async function Home() {
  const rows = await getContent();

  return (
    <main className="min-h-screen w-full">
      <Timeline rows={rows} />
    </main>
  );
}
