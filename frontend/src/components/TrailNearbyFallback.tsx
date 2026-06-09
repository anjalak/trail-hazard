import { AppLinkButton } from "@/components/AppLinkButton";
import { SectionCard } from "@/components/SectionCard";
import { StatusMessage } from "@/components/StatusMessage";
import { getNearbyTrails } from "@/lib/graphql";

type TrailNearbyFallbackProps = {
  trailId: number;
  lat: number;
  lng: number;
};

export function TrailNearbyFallbackSkeleton() {
  return (
    <SectionCard labelledBy="trail-no-recent-info-heading" className="space-y-3" aria-busy="true" aria-live="polite">
      <div className="h-8 w-56 max-w-xs animate-pulse rounded bg-appText/15" aria-hidden />
      <div className="h-16 animate-pulse rounded-lg bg-appText/10" aria-hidden />
      <div className="space-y-2">
        <div className="h-16 animate-pulse rounded-md bg-appText/10" aria-hidden />
        <div className="h-16 animate-pulse rounded-md bg-appText/10" aria-hidden />
        <div className="h-16 animate-pulse rounded-md bg-appText/10" aria-hidden />
      </div>
    </SectionCard>
  );
}

export async function TrailNearbyFallback({ trailId, lat, lng }: TrailNearbyFallbackProps) {
  const nearbyFallback = await getNearbyTrails(lat, lng, 25);
  const nearbyHikes = nearbyFallback.filter((trail) => trail.id !== trailId).slice(0, 5);

  return (
    <SectionCard labelledBy="trail-no-recent-info-heading" className="space-y-3">
      <h2 id="trail-no-recent-info-heading" className="text-2xl text-appText">
        No recent info for this hike
      </h2>
      <StatusMessage
        message="We do not have fresh hazard signals for this trail yet. Check nearby hikes for relative conditions."
        tone="muted"
      />
      {nearbyHikes.length ? (
        <ul className="space-y-2">
          {nearbyHikes.map((trail) => (
            <li key={trail.id} className="rounded-md border border-borderSubtle bg-[#f2f6f5] p-3 text-sm">
              <a href={`/trails/${trail.id}`} className="font-medium text-appText underline">
                {trail.name}
              </a>
              <p className="mt-1 text-[#5c6766]">
                {trail.location?.city ?? "Unknown city"}, {trail.location?.state_code ?? "Unknown state"}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <StatusMessage message="No nearby hikes available from this location yet." tone="muted" />
      )}
      <AppLinkButton href="/explore" variant="primary">
        See nearby hikes on map
      </AppLinkButton>
    </SectionCard>
  );
}
