import { SectionCard } from "@/components/SectionCard";

export default function ExploreLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <SectionCard className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded bg-appText/15" aria-hidden />
          <div className="h-10 w-56 max-w-md animate-pulse rounded bg-appText/15" aria-hidden />
        </div>
        <div className="h-5 w-28 animate-pulse rounded bg-appText/15" aria-hidden />
      </SectionCard>

      <SectionCard className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-appText/15" aria-hidden />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="h-11 flex-1 animate-pulse rounded-md bg-appText/10" aria-hidden />
          <div className="h-11 w-full animate-pulse rounded-md bg-appText/10 sm:w-36" aria-hidden />
        </div>
        <div className="h-[min(50vh,20rem)] min-h-[220px] animate-pulse rounded-lg bg-appText/10 sm:h-80" aria-hidden />
        <div className="space-y-2">
          <div className="h-14 animate-pulse rounded-md bg-appText/10" aria-hidden />
          <div className="h-14 animate-pulse rounded-md bg-appText/10" aria-hidden />
          <div className="h-14 animate-pulse rounded-md bg-appText/10" aria-hidden />
        </div>
      </SectionCard>
    </div>
  );
}
