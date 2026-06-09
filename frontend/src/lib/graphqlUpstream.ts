export const GRAPHQL_REVALIDATE_DEFAULT = 60;
export const GRAPHQL_REVALIDATE_HAZARDS_GEOJSON = 120;

export function getGraphqlUpstreamUrl(): string {
  return (
    process.env.GRAPHQL_UPSTREAM_URL ??
    process.env.NEXT_PUBLIC_GRAPHQL_URL ??
    "http://localhost:8000/graphql"
  );
}

export function getHealthUrlFromGraphql(graphqlUrl: string): string {
  const url = new URL(graphqlUrl);
  url.pathname = "/health";
  url.search = "";
  return url.toString();
}

export function getRevalidateSeconds(query: string): number {
  if (query.includes("trailHazardsGeojson")) {
    return GRAPHQL_REVALIDATE_HAZARDS_GEOJSON;
  }
  return GRAPHQL_REVALIDATE_DEFAULT;
}

/** Round lat/lng so nearby cache keys bucket ~100m apart. */
export function bucketVariables(variables?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!variables) {
    return undefined;
  }
  const out = { ...variables };
  for (const key of ["lat", "lng"] as const) {
    const value = out[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = Math.round(value * 1000) / 1000;
    }
  }
  return out;
}

export async function fetchGraphQLUpstream(
  query: string,
  variables?: Record<string, unknown>,
  revalidate?: number
): Promise<{ data?: unknown; errors?: { message: string }[] }> {
  const upstream = getGraphqlUpstreamUrl();
  const bucketed = bucketVariables(variables);
  const ttl = revalidate ?? getRevalidateSeconds(query);

  let response: Response;
  try {
    response = await fetch(upstream, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: bucketed }),
      next: { revalidate: ttl }
    });
  } catch {
    throw new Error(`Failed to reach GraphQL upstream at ${upstream}`);
  }

  if (!response.ok) {
    throw new Error(`GraphQL upstream failed: ${response.status}`);
  }

  return (await response.json()) as { data?: unknown; errors?: { message: string }[] };
}
