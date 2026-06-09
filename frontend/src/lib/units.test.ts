import { describe, expect, it } from "vitest";

import {
  formatElevationM,
  formatLengthKm,
  formatTemperatureC,
  formatWindKph,
  kphToMph
} from "@/lib/units";

describe("units", () => {
  it("formats temperature in celsius and fahrenheit", () => {
    expect(formatTemperatureC(0)).toBe("0.0 °C (32.0 °F)");
    expect(formatTemperatureC(20)).toBe("20.0 °C (68.0 °F)");
  });

  it("formats wind in km/h and mph", () => {
    expect(formatWindKph(10)).toBe("10.0 km/h (6.2 mph)");
    expect(kphToMph(100)).toBeCloseTo(62.1371, 3);
  });

  it("formats length and elevation", () => {
    expect(formatLengthKm(10)).toBe("10.0 km (6.2 mi)");
    expect(formatElevationM(100)).toBe("100 m (328 ft)");
  });
});
