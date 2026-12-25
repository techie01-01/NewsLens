import { Dashboard } from "@/components/Dashboard";
import { getState } from "@/lib/pipeline";
import type { StateDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // On the very first visit the corpus is empty, so getState() runs the whole
  // pipeline (fetch feeds -> TF-IDF -> cluster -> summarise -> rank) server-side
  // and the page paints with real data already in place.
  const state = (await getState()) as unknown as StateDTO;
  return <Dashboard initial={state} />;
}
