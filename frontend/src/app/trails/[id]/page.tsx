import { Suspense } from "react";

import { AppLinkButton } from "@/components/AppLinkButton";
import { ElevationProfileChart } from "@/components/ElevationProfileChart";
import { HazardBadge } from "@/components/HazardBadge";
import { SectionCard } from "@/components/SectionCard";
import { StatusMessage } from "@/components/StatusMessage";
import { TrailNearbyFallback, TrailNearbyFallbackSkeleton } from "@/components/TrailNearbyFallback";
import { getTrailConditions } from "@/lib/graphql";
import { formatElevationM, formatLengthKm, formatTemperatureC, formatWindKph } from "@/lib/units";

export const revalidate = 60;

type TrailPageProps = {
  params: { id: string };
};

function formatSeenDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "Unknown date";
  }
  return parsed.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function formatDifficulty(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatEstimatedTime(hours?: number | null): string {
  if (hours == null || hours <= 0) {
    return "Not estimated yet";
  }
  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);
  if (wholeHours === 0) {
    return `${minutes} min`;
  }
  if (minutes === 0) {
    return `${wholeHours} hr`;
  }
  return `${wholeHours} hr ${minutes} min`;
}

function formatGeometryQuality(value?: string | null): string | null {
  if (!value) {
    return null;
  }
  if (value === "imported_nps") {
    return "NPS surveyed route";
  }
  if (value === "synthetic") {
    return "Approximate route";
  }
  return value.replace(/_/g, " ");
}

function parseSeasonalBullets(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item));
    }
  } catch {
    // fall through
  }
  return value ? [value] : [];
}

export default async function TrailPage({ params }: TrailPageProps) {
  const trailId = Number(params.id);
  const conditions = await getTrailConditions(trailId);

  if (!conditions) {
    return (
      <div className="space-y-4">
        <p className="text-lg font-semibold text-appText">Trail not found.</p>
        <AppLinkButton href="/" variant="text" className="justify-start px-0 py-0">
          Back to search
        </AppLinkButton>
      </div>
    );
  }

  const shouldLoadNearby = !conditions.has_recent_info && conditions.lat != null && conditions.lng != null;
  const locationParts = [
    conditions.location?.park_name,
    conditions.location?.city,
    conditions.location?.state_code
  ].filter(Boolean);
  const weather = conditions.weather_snapshot;
  const guidance = weather?.guidance;
  const terrain = conditions.terrain;
  const nature = conditions.nature;
  const seasonal = conditions.seasonal_intel;
  const park = conditions.park_context;
  const geometryLabel = formatGeometryQuality(conditions.geometry_quality);
  const displayGainM = terrain?.elevation_gain_m ?? conditions.elevation_gain_m;
  const displayTimeHours = terrain?.estimated_time_hours ?? conditions.estimated_time_hours;
  const hasHazards = conditions.hazard_summary.types.length > 0;

  const hazardsSection = (
    <SectionCard as="article" labelledBy="trail-hazards-heading" className="space-y-4">
      <header>
        <h2 id="trail-hazards-heading" className="text-2xl text-appText">
          Hazards and notices
        </h2>
        <p className="text-sm text-[#3c4a4b]">
          Official and reported hazard signals when available — always verify with land managers before you go.
        </p>
      </header>
      {hasHazards ? (
        <div className="grid gap-3 md:grid-cols-2">
          {conditions.hazard_summary.types.map((type) => (
            <HazardBadge key={type} type={type} severity={conditions.hazard_summary.highest_severity} />
          ))}
        </div>
      ) : (
        <StatusMessage message="No active hazards currently reported for this trail." tone="muted" />
      )}
      <p className="text-xs text-[#5c6766]">
        Risk score {conditions.overall_score}/100 · {conditions.hazard_summary.active_count} active signal
        {conditions.hazard_summary.active_count === 1 ? "" : "s"}
      </p>
    </SectionCard>
  );

  const hazardObservationsSection = conditions.has_recent_info ? (
    <SectionCard labelledBy="trail-observations-heading" className="space-y-3">
      <h2 id="trail-observations-heading" className="text-2xl text-appText">
        Recent hazard observations
      </h2>
      {conditions.active_hazards.length ? (
        <ul className="space-y-2">
          {conditions.active_hazards.map((hazard) => {
            return (
              <li key={hazard.id} className="rounded-md border border-borderSubtle bg-[#f2f6f5] p-3 text-sm">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <p className="font-medium capitalize">{hazard.type.replace(/_/g, " ")}</p>
                  <p className="shrink-0 text-xs text-signal">Seen {formatSeenDate(hazard.reported_at)}</p>
                </div>
                <p className="mt-1 text-[#2f3d3f]">{hazard.raw_text ?? "No details provided."}</p>
                <p className="mt-1 text-[#5c6766]">Signal source: {hazard.source}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <StatusMessage message="No hazard observations available for this hike right now." tone="muted" />
      )}
    </SectionCard>
  ) : null;

  const weatherSection = (
    <SectionCard labelledBy="trail-weather-heading" className="space-y-4">
        <header>
          <h2 id="trail-weather-heading" className="text-2xl text-appText">
            Weather and comfort
          </h2>
          <p className="text-sm text-[#3c4a4b]">
            Current conditions at the trailhead with practical guidance. Rain outlook covers today only at this location.
          </p>
        </header>
        {weather ? (
          <div className="space-y-4">
            {guidance ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-borderSubtle bg-[#eef5f3] p-4">
                  <p className="text-lg font-semibold text-appText">{guidance.comfort_summary}</p>
                  {guidance.alerts.length ? (
                    <ul className="mt-2 space-y-1 text-sm text-[#2f3d3f]">
                      {guidance.alerts.map((alert) => (
                        <li key={alert}>• {alert}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5c6766]">
                    Rain today at this location
                  </h3>
                  <p className="mt-2 text-sm text-[#2f3d3f]">{guidance.rain_summary}</p>
                </div>
              </div>
            ) : null}
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
                <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Temperature</dt>
                <dd className="mt-1 text-base font-semibold leading-snug text-appText sm:text-lg">
                  {formatTemperatureC(weather.temperature_c)}
                </dd>
                {weather.apparent_temperature_c != null ? (
                  <dd className="mt-1 text-xs leading-snug text-[#5c6766]">
                    Feels like {formatTemperatureC(weather.apparent_temperature_c)}
                  </dd>
                ) : null}
              </div>
              <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
                <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Wind</dt>
                <dd className="mt-1 text-base font-semibold leading-snug text-appText sm:text-lg">
                  {formatWindKph(weather.wind_kph)}
                </dd>
                {guidance ? (
                  <dd className="mt-1 text-xs text-[#5c6766]">
                    {guidance.wind_label} — {guidance.wind_advice}
                  </dd>
                ) : null}
              </div>
              <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
                <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Humidity</dt>
                <dd className="mt-1 text-lg font-semibold text-appText">
                  {weather.relative_humidity_pct != null
                    ? `${Math.round(weather.relative_humidity_pct)}%`
                    : "Unavailable"}
                </dd>
                <dd className="mt-1 text-xs text-[#5c6766]">
                  {weather.relative_humidity_pct != null
                    ? "Current relative humidity at trailhead (Open-Meteo model)."
                    : "Refresh the page after a minute if this stays blank."}
                </dd>
              </div>
              <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
                <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">UV index</dt>
                <dd className="mt-1 text-lg font-semibold text-appText">
                  {weather.uv_index_max != null ? weather.uv_index_max.toFixed(1) : "n/a"}
                </dd>
              </div>
            </dl>
            {guidance && guidance.gear_recommendations.length ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#5c6766]">What to bring</h3>
                <ul className="flex flex-wrap gap-2">
                  {guidance.gear_recommendations.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-borderSubtle bg-[#f2f6f5] px-3 py-1 text-sm text-[#2f3d3f]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : guidance ? (
              <StatusMessage message="No special gear recommended for current conditions." tone="muted" />
            ) : null}
            <p className="text-xs text-[#5c6766]">
              Updated {formatSeenDate(weather.fetched_at)} · Refreshes after {formatSeenDate(weather.expires_at)} ·
              Data from Open-Meteo
            </p>
          </div>
        ) : (
          <StatusMessage message="Weather provider data is temporarily unavailable." tone="muted" />
        )}
    </SectionCard>
  );

  return (
    <div className="space-y-5">
      <SectionCard labelledBy="trail-summary-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 space-y-3">
            <p className="text-xs uppercase tracking-[0.22em] text-signal">Trail overview</p>
            <h1 id="trail-summary-heading" className="text-4xl font-extrabold text-appText sm:text-5xl">
              {conditions.name}
            </h1>
            <p className="text-sm font-medium text-[#3c4a4b]">
              {locationParts.length ? locationParts.join(" · ") : `${conditions.region} region`}
            </p>
            {geometryLabel ? (
              <p className="inline-flex rounded-full border border-borderSubtle bg-[#eef5f3] px-3 py-1 text-xs font-medium text-[#2f3d3f]">
                {geometryLabel}
              </p>
            ) : null}
            {park?.url ? (
              <p className="text-sm text-[#3c4a4b]">
                <a href={park.url} className="underline decoration-accent/70 underline-offset-4 hover:text-accent">
                  {park.full_name ?? "National Park Service park page"}
                </a>
              </p>
            ) : null}
          </div>
          <AppLinkButton
            href="/"
            variant="text"
            className="shrink-0 justify-start px-0 py-0 text-appText hover:text-[#1f3033] sm:min-h-[44px]"
          >
            Back to search
          </AppLinkButton>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
            <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Length</dt>
            <dd className="mt-1 text-xl font-semibold text-appText">{formatLengthKm(conditions.length_km)}</dd>
          </div>
          <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
            <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Difficulty</dt>
            <dd className="mt-1 text-xl font-semibold capitalize text-appText">
              {formatDifficulty(conditions.difficulty)}
            </dd>
          </div>
          <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
            <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Elevation gain</dt>
            <dd className="mt-1 text-xl font-semibold text-appText">{formatElevationM(displayGainM)}</dd>
          </div>
          <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
            <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Estimated time</dt>
            <dd className="mt-1 text-xl font-semibold text-appText">{formatEstimatedTime(displayTimeHours)}</dd>
          </div>
        </dl>
      </SectionCard>

      {hasHazards ? (
        <>
          {hazardsSection}
          {hazardObservationsSection}
        </>
      ) : null}

      {weatherSection}

      {terrain ? (
        <SectionCard labelledBy="trail-terrain-heading" className="space-y-4">
          <header>
            <h2 id="trail-terrain-heading" className="text-2xl text-appText">
              Terrain and elevation
            </h2>
            <p className="text-sm text-[#3c4a4b]">
              Profile derived from trail geometry and Open-Meteo elevation data. Cached for about two weeks.
            </p>
          </header>
          <ElevationProfileChart points={terrain.elevation_profile} lengthKm={conditions.length_km} />
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
              <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Max grade</dt>
              <dd className="mt-1 text-lg font-semibold text-appText">{terrain.max_grade_pct.toFixed(1)}%</dd>
            </div>
            <div className="rounded-lg border border-borderSubtle bg-surfaceMuted p-3">
              <dt className="text-xs uppercase tracking-[0.14em] text-[#5c6766]">Total gain (DEM)</dt>
              <dd className="mt-1 text-lg font-semibold text-appText">{formatElevationM(terrain.elevation_gain_m)}</dd>
            </div>
          </dl>
          {terrain.steepest_segment_summary ? (
            <StatusMessage message={terrain.steepest_segment_summary} tone="default" />
          ) : null}
        </SectionCard>
      ) : null}

      {seasonal || nature ? (
        <SectionCard labelledBy="trail-nature-heading" className="space-y-4">
          <header>
            <h2 id="trail-nature-heading" className="text-2xl text-appText">
              Nature and season
            </h2>
            <p className="text-sm text-[#3c4a4b]">
              Month-aware park guidance plus citizen-science species reported near this trail.
            </p>
          </header>
          {park?.description ? (
            <p className="text-sm text-[#2f3d3f]">{park.description}</p>
          ) : null}
          {seasonal ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#5c6766]">
                This month (month {seasonal.month})
              </h3>
              {parseSeasonalBullets(seasonal.wildlife_alerts).length ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5c6766]">Wildlife</p>
                  <ul className="mt-1 space-y-1 text-sm text-[#2f3d3f]">
                    {parseSeasonalBullets(seasonal.wildlife_alerts).map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {parseSeasonalBullets(seasonal.plant_warnings).length ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5c6766]">Plants</p>
                  <ul className="mt-1 space-y-1 text-sm text-[#2f3d3f]">
                    {parseSeasonalBullets(seasonal.plant_warnings).map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {seasonal.gear_recommendations.length ? (
                <ul className="flex flex-wrap gap-2">
                  {seasonal.gear_recommendations.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-borderSubtle bg-[#f2f6f5] px-3 py-1 text-sm text-[#2f3d3f]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          {nature?.species.length ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#5c6766]">
                Commonly reported nearby
              </h3>
              <ul className="space-y-2">
                {nature.species.map((species) => (
                  <li
                    key={`${species.name}-${species.scientific_name ?? "unknown"}`}
                    className="rounded-md border border-borderSubtle bg-[#f2f6f5] p-3 text-sm"
                  >
                    <p className="font-medium text-appText">{species.name}</p>
                    <p className="text-[#5c6766]">
                      {species.iconic_taxon ?? "Species"} · {species.observation_count} observations nearby
                    </p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[#5c6766]">{nature.disclaimer}</p>
            </div>
          ) : (
            <StatusMessage message="No nearby species observations cached yet for this trail." tone="muted" />
          )}
        </SectionCard>
      ) : null}

      {!hasHazards ? hazardsSection : null}
      {!hasHazards ? hazardObservationsSection : null}

      {shouldLoadNearby ? (
        <Suspense fallback={<TrailNearbyFallbackSkeleton />}>
          <TrailNearbyFallback trailId={trailId} lat={conditions.lat!} lng={conditions.lng!} />
        </Suspense>
      ) : null}

      <SectionCard labelledBy="trail-reports-status-heading" className="space-y-2">
        <h2 id="trail-reports-status-heading" className="text-lg text-appText">
          Reports status
        </h2>
        <StatusMessage
          message="Account-based reviews and report submissions are deferred until user accounts and moderation controls are enabled."
          tone="default"
          className="text-xs text-[#5c6766]"
        />
      </SectionCard>
    </div>
  );
}
