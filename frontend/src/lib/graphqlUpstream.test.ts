import { describe, expect, it } from "vitest";

import { bucketVariables, getHealthUrlFromGraphql, getRevalidateSeconds } from "@/lib/graphqlUpstream";

describe("graphqlUpstream", () => {
  it("buckets lat/lng to three decimal places", () => {
    expect(bucketVariables({ lat: 47.414159, lng: -121.428271, km: 25 })).toEqual({
      lat: 47.414,
      lng: -121.428,
      km: 25
    });
  });

  it("uses longer TTL for hazard geojson queries", () => {
    expect(getRevalidateSeconds("query { trailHazardsGeojson(trailId: 1) }")).toBe(120);
    expect(getRevalidateSeconds("query { nearbyTrails(lat: 1, lng: 2, km: 3) { id } }")).toBe(60);
  });

  it("derives health URL from graphql upstream URL", () => {
    expect(getHealthUrlFromGraphql("https://trailintel-api.onrender.com/graphql")).toBe(
      "https://trailintel-api.onrender.com/health"
    );
  });
});
