import { NextResponse } from "next/server";

import { getGraphqlUpstreamUrl, getHealthUrlFromGraphql } from "@/lib/graphqlUpstream";

export async function GET() {
  const healthUrl = getHealthUrlFromGraphql(getGraphqlUpstreamUrl());

  try {
    const response = await fetch(healthUrl, { cache: "no-store" });
    if (!response.ok) {
      return NextResponse.json({ status: "error", upstreamStatus: response.status }, { status: 502 });
    }
    const payload = (await response.json()) as { status?: string };
    return NextResponse.json({ status: payload.status ?? "ok" });
  } catch {
    return NextResponse.json({ status: "unreachable" }, { status: 502 });
  }
}
