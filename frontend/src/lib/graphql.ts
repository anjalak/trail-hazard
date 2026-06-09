import { bucketVariables, fetchGraphQLUpstream, getGraphqlUpstreamUrl } from "@/lib/graphqlUpstream";
import { Trail, TrailConditions } from "@/types";

type TrailFilters = {
  stateCode?: string;
  city?: string;
  parkType?: string;
  parkNameContains?: string;
};

/** One UI row per trail name per region+state (NPS segments share trails.region; avoid park_name vs region mismatches). */
function dedupeTrailsForUi(trails: Trail[]): Trail[] {
  const seen = new Set<string>();
  const out: Trail[] = [];
  for (const t of trails) {
    const state = (t.location?.state_code ?? "").trim().toLowerCase();
    const region = t.region.trim().toLowerCase().replace(/\s+/g, " ");
    const name = t.name.trim().toLowerCase().replace(/\s+/g, " ");
    const key = `${state}\0${region}\0${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function _fetchHint(): string {
  const upstream = getGraphqlUpstreamUrl();
  const parts: string[] = [];
  if (!upstream.includes("/graphql")) {
    parts.push(`GRAPHQL_UPSTREAM_URL should end with /graphql (e.g. https://trailintel-api.onrender.com/graphql).`);
  }
  if (typeof window !== "undefined") {
    parts.push(`Browser reads go through /api/graphql on this site. Check Vercel deploy logs if that route returns 502.`);
  } else if (!process.env.GRAPHQL_UPSTREAM_URL) {
    parts.push(`Set GRAPHQL_UPSTREAM_URL on Vercel for server-side trail page fetches.`);
  }
  return parts.length ? ` ${parts.join(" ")}` : "";
}

function parseGraphQLPayload<T>(payload: { data?: T; errors?: { message: string }[] }): T {
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((err) => err.message).join(", "));
  }
  if (!payload.data) {
    throw new Error("GraphQL response did not include data.");
  }
  return payload.data;
}

async function executeGraphQLServer<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  try {
    const payload = await fetchGraphQLUpstream(query, bucketVariables(variables));
    return parseGraphQLPayload<T>(payload as { data?: T; errors?: { message: string }[] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GraphQL request failed";
    throw new Error(`${message}${_fetchHint()}`);
  }
}

async function executeGraphQLClient<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      cache: "no-store"
    });
  } catch {
    throw new Error(`Failed to reach /api/graphql.${_fetchHint()}`);
  }

  if (!response.ok) {
    throw new Error(`GraphQL request failed: ${response.status}`);
  }

  const payload = (await response.json()) as { data?: T; errors?: { message: string }[] };
  return parseGraphQLPayload(payload);
}

async function executeGraphQL<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  if (typeof window === "undefined") {
    return executeGraphQLServer<T>(query, variables);
  }
  return executeGraphQLClient<T>(query, variables);
}

export async function searchTrailsByName(query: string, filters?: TrailFilters): Promise<Trail[]> {
  const data = await executeGraphQL<{
    searchTrailsByName: Array<{
      id: number;
      name: string;
      region: string;
      lat?: number | null;
      lng?: number | null;
      difficulty: string;
      lengthKm: number;
      elevationGainM: number;
      traversabilityScore: number;
      location?: {
        stateCode: string;
        city?: string | null;
        parkName?: string | null;
        parkType?: string | null;
        county?: string | null;
      } | null;
    }>;
  }>(
    `query SearchTrailsByName(
      $query: String!
      $limit: Int!
      $stateCode: String
      $city: String
      $parkType: String
      $parkNameContains: String
    ) {
      searchTrailsByName(
        query: $query
        limit: $limit
        stateCode: $stateCode
        city: $city
        parkType: $parkType
        parkNameContains: $parkNameContains
      ) {
        id
        name
        region
        lat
        lng
        location {
          stateCode
          city
          parkName
          parkType
          county
        }
        difficulty
        lengthKm
        elevationGainM
        traversabilityScore
      }
    }`,
    {
      query,
      limit: 8,
      stateCode: filters?.stateCode,
      city: filters?.city,
      parkType: filters?.parkType,
      parkNameContains: filters?.parkNameContains
    }
  );
  const mapped = data.searchTrailsByName.map((trail) => ({
    id: trail.id,
    name: trail.name,
    region: trail.region,
    lat: trail.lat,
    lng: trail.lng,
    location: trail.location
      ? {
          state_code: trail.location.stateCode,
          city: trail.location.city,
          park_name: trail.location.parkName,
          park_type: trail.location.parkType,
          county: trail.location.county
        }
      : null,
    difficulty: trail.difficulty,
    length_km: trail.lengthKm,
    elevation_gain_m: trail.elevationGainM,
    traversability_score: trail.traversabilityScore
  }));
  return dedupeTrailsForUi(mapped);
}

export async function getTrailConditions(trailId: number): Promise<TrailConditions | null> {
  const data = await executeGraphQL<{ trailConditions: TrailConditions | null }>(
    `query TrailConditions($trailId: Int!) {
      trailConditions(trailId: $trailId) {
        trailId
        name
        region
        lat
        lng
        location {
          stateCode
          city
          parkName
          parkType
          county
        }
        overallScore
        hazardSummary {
          activeCount
          highestSeverity
          types
        }
        activeHazards {
          id
          type
          severity
          source
          confidence
          reportedAt
          rawText
        }
        recentHazardCount
        hasRecentInfo
        recentReports {
          id
          conditionTags
          notes
          reporterName
          upvotes
        }
        weatherSnapshot {
          provider
          summary
          temperatureC
          windKph
          fetchedAt
          expiresAt
        }
      }
    }`,
    { trailId }
  );

  const raw = data.trailConditions as unknown as {
    trailId: number;
    region: string;
    lat?: number | null;
    lng?: number | null;
    location?: {
      stateCode: string;
      city?: string | null;
      parkName?: string | null;
      parkType?: string | null;
      county?: string | null;
    } | null;
    overallScore: number;
    hazardSummary: { activeCount: number; highestSeverity: "low" | "medium" | "high"; types: string[] };
    activeHazards: {
      id: number;
      type: string;
      severity: "low" | "medium" | "high";
      source: string;
      confidence: number;
      reportedAt: string;
      rawText?: string | null;
    }[];
    recentHazardCount: number;
    hasRecentInfo: boolean;
    recentReports: { id: number; conditionTags: string[]; notes?: string; reporterName?: string; upvotes: number }[];
    weatherSnapshot?: {
      provider: string;
      summary: string;
      temperatureC?: number | null;
      windKph?: number | null;
      fetchedAt: string;
      expiresAt: string;
    } | null;
    name: string;
  } | null;

  if (!raw) {
    return null;
  }

  return {
    trail_id: raw.trailId,
    name: raw.name,
    region: raw.region,
    lat: raw.lat,
    lng: raw.lng,
    location: raw.location
      ? {
          state_code: raw.location.stateCode,
          city: raw.location.city,
          park_name: raw.location.parkName,
          park_type: raw.location.parkType,
          county: raw.location.county
        }
      : null,
    overall_score: raw.overallScore,
    hazard_summary: {
      active_count: raw.hazardSummary.activeCount,
      highest_severity: raw.hazardSummary.highestSeverity,
      types: raw.hazardSummary.types
    },
    active_hazards: raw.activeHazards.map((hazard) => ({
      id: hazard.id,
      type: hazard.type,
      severity: hazard.severity,
      source: hazard.source,
      confidence: hazard.confidence,
      reported_at: hazard.reportedAt,
      raw_text: hazard.rawText
    })),
    recent_hazard_count: raw.recentHazardCount,
    has_recent_info: raw.hasRecentInfo,
    recent_reports: raw.recentReports.map((report) => ({
      id: report.id,
      condition_tags: report.conditionTags,
      notes: report.notes,
      reporter_name: report.reporterName,
      upvotes: report.upvotes
    })),
    weather_snapshot: raw.weatherSnapshot
      ? {
          provider: raw.weatherSnapshot.provider,
          summary: raw.weatherSnapshot.summary,
          temperature_c: raw.weatherSnapshot.temperatureC,
          wind_kph: raw.weatherSnapshot.windKph,
          fetched_at: raw.weatherSnapshot.fetchedAt,
          expires_at: raw.weatherSnapshot.expiresAt
        }
      : null
  };
}

export async function getNearbyTrails(lat: number, lng: number, km: number, filters?: TrailFilters): Promise<Trail[]> {
  const data = await executeGraphQL<{
    nearbyTrails: Array<{
      id: number;
      name: string;
      region: string;
      lat?: number | null;
      lng?: number | null;
      difficulty: string;
      lengthKm: number;
      elevationGainM: number;
      traversabilityScore: number;
      location?: {
        stateCode: string;
        city?: string | null;
        parkName?: string | null;
        parkType?: string | null;
        county?: string | null;
      } | null;
    }>;
  }>(
    `query NearbyTrails(
      $lat: Float!
      $lng: Float!
      $km: Float!
      $stateCode: String
      $city: String
      $parkType: String
      $parkNameContains: String
    ) {
      nearbyTrails(
        lat: $lat
        lng: $lng
        km: $km
        stateCode: $stateCode
        city: $city
        parkType: $parkType
        parkNameContains: $parkNameContains
      ) {
        id
        name
        region
        lat
        lng
        location {
          stateCode
          city
          parkName
          parkType
          county
        }
        difficulty
        lengthKm
        elevationGainM
        traversabilityScore
      }
    }`,
    {
      lat,
      lng,
      km,
      stateCode: filters?.stateCode,
      city: filters?.city,
      parkType: filters?.parkType,
      parkNameContains: filters?.parkNameContains
    }
  );
  const mapped = data.nearbyTrails.map((trail) => ({
    id: trail.id,
    name: trail.name,
    region: trail.region,
    lat: trail.lat,
    lng: trail.lng,
    location: trail.location
      ? {
          state_code: trail.location.stateCode,
          city: trail.location.city,
          park_name: trail.location.parkName,
          park_type: trail.location.parkType,
          county: trail.location.county
        }
      : null,
    difficulty: trail.difficulty,
    length_km: trail.lengthKm,
    elevation_gain_m: trail.elevationGainM,
    traversability_score: trail.traversabilityScore
  }));
  return dedupeTrailsForUi(mapped);
}

export type GeoJsonFeatureCollection = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: {
      type: "Point";
      coordinates: [number, number];
    };
    properties: Record<string, unknown>;
  }>;
};

export async function getTrailHazardsGeoJson(trailId: number): Promise<GeoJsonFeatureCollection> {
  const data = await executeGraphQL<{ trailHazardsGeojson: GeoJsonFeatureCollection }>(
    `query TrailHazardsGeoJson($trailId: Int!) {
      trailHazardsGeojson(trailId: $trailId)
    }`,
    { trailId }
  );
  return data.trailHazardsGeojson;
}
