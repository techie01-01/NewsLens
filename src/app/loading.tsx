import { IconLoader } from "@/components/Icons";
import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[1560px] px-4 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <IconLoader size={18} className="animate-spin text-ember" />
        <div>
          <p className="font-display text-[17px] font-semibold text-bone">
            Building the corpus…
          </p>
          <p className="num mt-0.5 text-[11px] text-faint">
            fetching 12 feeds → tf-idf matrix → agglomerative clustering → extractive summaries →
            personalised ranking
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[86px]" />
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="grid gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[168px]" />
          ))}
        </div>
        <div className="grid gap-3">
          <Skeleton className="h-[280px]" />
          <Skeleton className="h-[200px]" />
        </div>
      </div>
    </div>
  );
}
