"use client";

import {
  formatDistanceAlongRoute,
  formatElevationCompactM,
  formatElevationM,
  formatLengthKm,
  metersToFeet
} from "@/lib/units";

type ProfilePoint = {
  distance_ratio: number;
  elevation_m: number;
};

type ElevationProfileChartProps = {
  points: ProfilePoint[];
  lengthKm?: number;
};

function elevationTicks(minElevation: number, maxElevation: number): number[] {
  const range = Math.max(maxElevation - minElevation, 1);
  const roughStep = range / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  let step = magnitude;
  if (normalized <= 1) {
    step = magnitude;
  } else if (normalized <= 2) {
    step = 2 * magnitude;
  } else if (normalized <= 5) {
    step = 5 * magnitude;
  } else {
    step = 10 * magnitude;
  }

  const start = Math.floor(minElevation / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= maxElevation + step * 0.01; value += step) {
    if (value >= minElevation - step * 0.01 && value <= maxElevation + step * 0.01) {
      ticks.push(Math.round(value));
    }
  }
  if (ticks.length < 2) {
    return [Math.round(minElevation), Math.round(maxElevation)];
  }
  return ticks;
}

function formatYAxisTick(meters: number): string {
  const feet = Math.round(metersToFeet(meters));
  return `${meters} m`;
}

function formatYAxisSubtick(meters: number): string {
  const feet = Math.round(metersToFeet(meters));
  return `${feet} ft`;
}

export function ElevationProfileChart({ points, lengthKm }: ElevationProfileChartProps) {
  if (points.length < 2) {
    return null;
  }

  const elevations = points.map((point) => point.elevation_m);
  const minElevation = Math.min(...elevations);
  const maxElevation = Math.max(...elevations);
  const range = Math.max(maxElevation - minElevation, 1);
  const totalGain = points.reduce((gain, point, index) => {
    if (index === 0) {
      return gain;
    }
    const delta = point.elevation_m - points[index - 1].elevation_m;
    return gain + (delta > 0 ? delta : 0);
  }, 0);

  const width = 480;
  const height = 212;
  const marginLeft = 56;
  const marginRight = 16;
  const marginTop = 16;
  const marginBottom = 40;
  const plotWidth = width - marginLeft - marginRight;
  const plotHeight = height - marginTop - marginBottom;

  const yTicks = elevationTicks(minElevation, maxElevation);
  const yMin = Math.min(minElevation, yTicks[0] ?? minElevation);
  const yMax = Math.max(maxElevation, yTicks[yTicks.length - 1] ?? maxElevation);
  const yRange = Math.max(yMax - yMin, 1);

  const xTicks = [0, 0.25, 0.5, 0.75, 1];

  function toX(distanceRatio: number, index: number): number {
    const ratio =
      distanceRatio > 0 || index === 0
        ? distanceRatio
        : index / Math.max(points.length - 1, 1);
    return marginLeft + ratio * plotWidth;
  }

  function toY(elevationM: number): number {
    return marginTop + plotHeight - ((elevationM - yMin) / yRange) * plotHeight;
  }

  const plotPoints = points.map((point, index) => ({
    x: toX(point.distance_ratio, index),
    y: toY(point.elevation_m),
    elevation_m: point.elevation_m,
    distance_ratio: point.distance_ratio
  }));

  const polyline = plotPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPath = [
    `M ${plotPoints[0].x} ${marginTop + plotHeight}`,
    ...plotPoints.map((point) => `L ${point.x} ${point.y}`),
    `L ${plotPoints[plotPoints.length - 1].x} ${marginTop + plotHeight}`,
    "Z"
  ].join(" ");

  const startPoint = plotPoints[0];
  const endPoint = plotPoints[plotPoints.length - 1];
  const peakPoint = plotPoints.reduce((peak, point) =>
    point.elevation_m > peak.elevation_m ? point : peak
  );

  const summary = `Elevation from ${formatElevationM(minElevation)} to ${formatElevationM(maxElevation)}, about ${formatElevationM(totalGain)} of climbing along the route.`;

  return (
    <figure className="w-full max-w-2xl">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Elevation profile along the trail"
        className="h-52 w-full text-accent sm:h-56"
      >
        <title>Elevation profile</title>
        <desc>{summary}</desc>

        <rect
          x={marginLeft}
          y={marginTop}
          width={plotWidth}
          height={plotHeight}
          fill="#f2f6f5"
          stroke="#d8e2df"
          strokeWidth="1"
          rx="4"
        />

        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={`y-${tick}`}>
              <line
                x1={marginLeft}
                y1={y}
                x2={marginLeft + plotWidth}
                y2={y}
                stroke="#d8e2df"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={marginLeft - 8}
                y={y - 2}
                textAnchor="end"
                fill="#5c6766"
                fontSize="9"
                fontFamily="system-ui, sans-serif"
              >
                {formatYAxisTick(tick)}
              </text>
              <text
                x={marginLeft - 8}
                y={y + 9}
                textAnchor="end"
                fill="#8a9593"
                fontSize="8"
                fontFamily="system-ui, sans-serif"
              >
                {formatYAxisSubtick(tick)}
              </text>
            </g>
          );
        })}

        {xTicks.map((tick) => {
          const x = marginLeft + tick * plotWidth;
          const label = formatDistanceAlongRoute(tick, lengthKm);
          return (
            <g key={`x-${tick}`}>
              <line
                x1={x}
                y1={marginTop}
                x2={x}
                y2={marginTop + plotHeight}
                stroke="#d8e2df"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={x}
                y={height - 18}
                textAnchor="middle"
                fill="#5c6766"
                fontSize="9"
                fontFamily="system-ui, sans-serif"
              >
                {label}
              </text>
            </g>
          );
        })}

        <text
          x={marginLeft + plotWidth / 2}
          y={height - 4}
          textAnchor="middle"
          fill="#3c4a4b"
          fontSize="10"
          fontWeight="600"
          fontFamily="system-ui, sans-serif"
        >
          {lengthKm != null && lengthKm > 0 ? "Distance along route" : "Progress along route"}
        </text>
        <text
          x={14}
          y={marginTop + plotHeight / 2}
          textAnchor="middle"
          fill="#3c4a4b"
          fontSize="10"
          fontWeight="600"
          fontFamily="system-ui, sans-serif"
          transform={`rotate(-90 14 ${marginTop + plotHeight / 2})`}
        >
          Elevation (m / ft)
        </text>

        <path d={areaPath} fill="currentColor" fillOpacity="0.12" stroke="none" />

        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polyline}
        />

        {(() => {
          const markers: Array<{ point: (typeof plotPoints)[0]; label: string; sublabel: string }> = [
            { point: startPoint, label: "Start", sublabel: formatElevationCompactM(startPoint.elevation_m) },
            { point: endPoint, label: "End", sublabel: formatElevationCompactM(endPoint.elevation_m) }
          ];
          const peakIsDistinct =
            peakPoint.distance_ratio > 0.08 &&
            peakPoint.distance_ratio < 0.92 &&
            peakPoint.elevation_m > minElevation + range * 0.05;
          if (peakIsDistinct) {
            markers.splice(1, 0, {
              point: peakPoint,
              label: "High",
              sublabel: formatElevationCompactM(peakPoint.elevation_m)
            });
          }
          return markers.map((marker, index) => (
            <g key={`marker-${marker.label}-${index}`}>
              <circle cx={marker.point.x} cy={marker.point.y} r="4" fill="#1f3033" stroke="#f2f6f5" strokeWidth="1.5" />
              <text
                x={marker.point.x}
                y={marker.point.y - 10}
                textAnchor="middle"
                fill="#2f3d3f"
                fontSize="9"
                fontWeight="600"
                fontFamily="system-ui, sans-serif"
              >
                {marker.label}
              </text>
              <text
                x={marker.point.x}
                y={marker.point.y + 18}
                textAnchor="middle"
                fill="#5c6766"
                fontSize="8"
                fontFamily="system-ui, sans-serif"
              >
                {marker.sublabel}
              </text>
            </g>
          ));
        })()}
      </svg>

      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5c6766]">
        <span>
          Low <strong className="font-semibold text-appText">{formatElevationM(minElevation)}</strong>
        </span>
        <span>
          High <strong className="font-semibold text-appText">{formatElevationM(maxElevation)}</strong>
        </span>
        <span>
          Climb <strong className="font-semibold text-appText">{formatElevationM(totalGain)}</strong>
        </span>
        {lengthKm != null && lengthKm > 0 ? (
          <span>
            Route <strong className="font-semibold text-appText">{formatLengthKm(lengthKm)}</strong>
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
