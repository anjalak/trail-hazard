const METERS_PER_FOOT = 3.28084;
const KM_PER_MILE = 0.621371;
const MM_PER_INCH = 25.4;
const CM_PER_INCH = 2.54;
const KPH_TO_MPH = 0.621371;

export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

export function kphToMph(kph: number): number {
  return kph * KPH_TO_MPH;
}

export function metersToFeet(meters: number): number {
  return meters * METERS_PER_FOOT;
}

export function kmToMiles(km: number): number {
  return km * KM_PER_MILE;
}

export function mmToInches(mm: number): number {
  return mm / MM_PER_INCH;
}

export function cmToInches(cm: number): number {
  return cm / CM_PER_INCH;
}

export function formatTemperatureC(celsius: number | null | undefined, decimals = 1): string {
  if (celsius == null || Number.isNaN(celsius)) {
    return "n/a";
  }
  const fahrenheit = celsiusToFahrenheit(celsius);
  return `${celsius.toFixed(decimals)} °C (${fahrenheit.toFixed(decimals)} °F)`;
}

export function formatWindKph(kph: number | null | undefined, decimals = 1): string {
  if (kph == null || Number.isNaN(kph)) {
    return "n/a";
  }
  const mph = kphToMph(kph);
  return `${kph.toFixed(decimals)} km/h (${mph.toFixed(decimals)} mph)`;
}

export function formatLengthKm(km: number, decimals = 1): string {
  if (km <= 0) {
    return "Not available yet";
  }
  const miles = kmToMiles(km);
  return `${km.toFixed(decimals)} km (${miles.toFixed(decimals)} mi)`;
}

export function formatElevationM(meters: number): string {
  if (meters <= 0) {
    return "Not available yet";
  }
  const feet = Math.round(metersToFeet(meters));
  return `${Math.round(meters)} m (${feet.toLocaleString("en-US")} ft)`;
}

export function formatElevationCompactM(meters: number): string {
  const feet = Math.round(metersToFeet(meters));
  return `${Math.round(meters)} m · ${feet.toLocaleString("en-US")} ft`;
}

export function formatPrecipitationMm(mm: number | null | undefined, decimals = 1): string {
  if (mm == null || Number.isNaN(mm)) {
    return "n/a";
  }
  const inches = mmToInches(mm);
  return `${mm.toFixed(decimals)} mm (${inches.toFixed(2)} in)`;
}

export function formatSnowCm(cm: number | null | undefined, decimals = 0): string {
  if (cm == null || Number.isNaN(cm)) {
    return "n/a";
  }
  const inches = cmToInches(cm);
  return `${cm.toFixed(decimals)} cm (${inches.toFixed(decimals)} in)`;
}

export function formatDistanceAlongRoute(ratio: number, lengthKm?: number): string {
  if (lengthKm != null && lengthKm > 0) {
    const km = ratio * lengthKm;
    const miles = kmToMiles(km);
    if (ratio === 0) {
      return "Start";
    }
    if (ratio === 1) {
      return `End · ${km.toFixed(1)} km (${miles.toFixed(1)} mi)`;
    }
    return `${km.toFixed(1)} km (${miles.toFixed(1)} mi)`;
  }
  if (ratio === 0) {
    return "Start";
  }
  if (ratio === 1) {
    return "End";
  }
  return `${Math.round(ratio * 100)}%`;
}
