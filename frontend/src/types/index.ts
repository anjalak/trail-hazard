export type TrailLocation = {
  state_code: string;
  city?: string | null;
  park_name?: string | null;
  park_type?: string | null;
  county?: string | null;
};

export type Trail = {
  id: number;
  name: string;
  region: string;
  location?: TrailLocation | null;
  lat?: number | null;
  lng?: number | null;
  /** GeoJSON LineString [[lng, lat], …] when API has geometry; explore map prefers `lat`/`lng` for pins. */
  route_coordinates?: number[][] | null;
  difficulty: string;
  length_km: number;
  elevation_gain_m: number;
  traversability_score: number;
};

export type WeatherGuidance = {
  wind_label: string;
  wind_advice: string;
  comfort_summary: string;
  rain_summary: string;
  gear_recommendations: string[];
  alerts: string[];
};

export type ElevationProfilePoint = {
  index: number;
  distance_ratio: number;
  elevation_m: number;
};

export type TrailTerrain = {
  elevation_gain_m: number;
  max_grade_pct: number;
  steepest_segment_summary?: string | null;
  elevation_profile: ElevationProfilePoint[];
  estimated_time_hours?: number | null;
  source: string;
  computed_at: string;
};

export type NatureSpecies = {
  name: string;
  scientific_name?: string | null;
  iconic_taxon?: string | null;
  observation_count: number;
};

export type TrailNature = {
  species: NatureSpecies[];
  source: string;
  fetched_at: string;
  disclaimer: string;
};

export type ParkContext = {
  park_code: string;
  full_name?: string | null;
  description?: string | null;
  url?: string | null;
  activities: string[];
};

export type SeasonalIntel = {
  month: number;
  wildlife_alerts: string;
  plant_warnings: string;
  gear_recommendations: string[];
  avg_temp_c: number;
  avg_snowpack_cm: number;
};

export type TrailConditions = {
  trail_id: number;
  name: string;
  region: string;
  location?: TrailLocation | null;
  lat?: number | null;
  lng?: number | null;
  difficulty: string;
  length_km: number;
  elevation_gain_m: number;
  estimated_time_hours?: number | null;
  geometry_quality?: string | null;
  overall_score: number;
  hazard_summary: {
    active_count: number;
    highest_severity: "low" | "medium" | "high";
    types: string[];
  };
  active_hazards: {
    id: number;
    type: string;
    severity: "low" | "medium" | "high";
    source: string;
    confidence: number;
    reported_at: string;
    raw_text?: string | null;
  }[];
  recent_hazard_count: number;
  has_recent_info: boolean;
  seasonal_intel?: SeasonalIntel | null;
  recent_reports: {
    id: number;
    condition_tags: string[];
    notes?: string | null;
    reporter_name?: string | null;
    upvotes: number;
  }[];
  weather_snapshot?: {
    provider: string;
    summary: string;
    temperature_c?: number | null;
    wind_kph?: number | null;
    apparent_temperature_c?: number | null;
    relative_humidity_pct?: number | null;
    precipitation_mm?: number | null;
    uv_index_max?: number | null;
    weather_code?: number | null;
    guidance?: WeatherGuidance | null;
    fetched_at: string;
    expires_at: string;
  } | null;
  terrain?: TrailTerrain | null;
  nature?: TrailNature | null;
  park_context?: ParkContext | null;
};
