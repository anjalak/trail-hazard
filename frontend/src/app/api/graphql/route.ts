import { unstable_cache } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

import { bucketVariables, fetchGraphQLUpstream, getRevalidateSeconds } from "@/lib/graphqlUpstream";

const cachedByTtl = new Map<
  number,
  (query: string, variablesJson: string) => Promise<{ data?: unknown; errors?: { message: string }[] }>
>();

function getCachedFetcher(revalidate: number) {
  const existing = cachedByTtl.get(revalidate);
  if (existing) {
    return existing;
  }

  const fetcher = unstable_cache(
    async (query: string, variablesJson: string) => {
      const variables = variablesJson ? (JSON.parse(variablesJson) as Record<string, unknown>) : undefined;
      return fetchGraphQLUpstream(query, variables, revalidate);
    },
    [`graphql-proxy-${revalidate}`],
    { revalidate }
  );

  cachedByTtl.set(revalidate, fetcher);
  return fetcher;
}

export async function POST(request: NextRequest) {
  let body: { query?: string; variables?: Record<string, unknown> };
  try {
    body = (await request.json()) as { query?: string; variables?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ errors: [{ message: "Invalid JSON body" }] }, { status: 400 });
  }

  if (!body.query || typeof body.query !== "string") {
    return NextResponse.json({ errors: [{ message: "Missing query" }] }, { status: 400 });
  }

  const variables = bucketVariables(body.variables);
  const variablesJson = JSON.stringify(variables ?? {});
  const revalidate = getRevalidateSeconds(body.query);

  try {
    const payload = await getCachedFetcher(revalidate)(body.query, variablesJson);
    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      { errors: [{ message: error instanceof Error ? error.message : "Upstream GraphQL failed" }] },
      { status: 502 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
