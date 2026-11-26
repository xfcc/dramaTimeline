import { Timeline } from "@/components/Timeline/Timeline";
import { getContent } from "@/lib/data";

export default async function Home() {
  const { dynasties, dramas } = await getContent();

  return (
    <main className="min-h-screen w-full">
      <Timeline dynasties={dynasties} dramas={dramas} />
    </main>
  );
}
