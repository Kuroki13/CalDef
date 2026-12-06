/**
 * Weight trend chart, as inline SVG.
 *
 * No charting library: a dependency-free server-rendered SVG keeps the
 * bundle small and works without JavaScript, and the shape here — two
 * series over a date axis — does not need a chart engine.
 *
 * The raw scale readings are drawn faintly and the smoothed trend boldly,
 * because the trend is what every decision in the app is based on and the
 * chart should make that hierarchy obvious (ARCHITECTURE §6).
 *
 * CalDef 2.0 (V3): "you" is the one purple series — the trend; readings are
 * neutral dots; a projection, when given, is dotted and labelled as one.
 * Three shapes, so nothing depends on telling colours apart.
 */

import { formatLongDate } from "@/lib/dates";
import type { TrendPoint } from "@/lib/tdee/trend";

type Props = {
  points: readonly TrendPoint[];
  unitLabel: string;
  /** Converts a stored kilogram value into the user's display unit. */
  toDisplay: (kg: number) => number;
  height?: number;
  /**
   * Where the current rate leads, drawn dotted past the last day: the
   * 28-day rate (kg per week) carried forward `days` days. An estimate,
   * labelled as one; omitted when there is no rate.
   */
  projection?: { kgPerWeek: number; days: number } | null;
};

// Drawn at about phone width, so its labels stay readable when scaled to a
// 360 px screen (they were 5 px at 720).
const WIDTH = 400;
const PADDING = { top: 10, right: 8, bottom: 22, left: 34 };

export function TrendChart({
  points,
  unitLabel,
  toDisplay,
  height = 190,
  projection = null,
}: Props) {
  if (points.length < 2) {
    return (
      <p className="text-muted-foreground text-sm">
        Two weigh-ins are needed before a trend can be drawn.
      </p>
    );
  }

  const last = points[points.length - 1];
  const ahead = projection && projection.days > 0 ? projection.days : 0;
  const projectedKg = ahead > 0 && projection ? last.trendKg + (projection.kgPerWeek * ahead) / 7 : null;
  const values = [
    ...points.flatMap((p) => (p.actualKg === null ? [p.trendKg] : [p.trendKg, p.actualKg])),
    ...(projectedKg === null ? [] : [projectedKg]),
  ];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  // A flat series would give a zero-height range and divide by zero.
  const pad = Math.max((rawMax - rawMin) * 0.1, 0.5);
  const min = rawMin - pad;
  const max = rawMax + pad;

  const plotWidth = WIDTH - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;

  const span = points.length - 1 + ahead;
  const x = (i: number) => PADDING.left + (i / span) * plotWidth;
  const y = (kg: number) =>
    PADDING.top + ((max - kg) / (max - min)) * plotHeight;

  const trendPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p.trendKg).toFixed(1)}`)
    .join(" ");

  const ticks = [max, (max + min) / 2, min];

  return (
    <figure className="w-full">
      {/* The legend says how to tell a reading from the trend: by shape,
          not only by shade. */}
      <div className="text-muted-foreground mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="bg-volt h-[3px] w-5 rounded-full" />
          Trend (smoothed)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-muted-foreground/60 size-2 rounded-full" />
          Weigh-ins
        </span>
        {projectedKg !== null ? (
          <span className="flex items-center gap-1.5">
            <span className="border-volt w-5 border-t-[3px] border-dotted" />
            Projection
          </span>
        ) : null}
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Weight from ${formatLongDate(points[0].date)} to ${formatLongDate(points[points.length - 1].date)}: smoothed trend ${toDisplay(points[0].trendKg).toFixed(1)} to ${toDisplay(points[points.length - 1].trendKg).toFixed(1)} ${unitLabel}, with ${points.filter((p) => p.actualKg !== null).length} weigh-ins${projectedKg === null ? "" : `; at the current rate, about ${toDisplay(projectedKg).toFixed(1)} ${unitLabel} in ${ahead} days (an estimate)`}`}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={y(value)}
              y2={y(value)}
              className="stroke-border"
              strokeWidth={1}
            />
            <text
              x={PADDING.left - 6}
              y={y(value) + 4}
              textAnchor="end"
              className="fill-muted-foreground text-[11px]"
            >
              {toDisplay(value).toFixed(1)}
            </text>
          </g>
        ))}

        {/* Raw readings, deliberately secondary to the trend line. */}
        {points.map((p, i) =>
          p.actualKg === null ? null : (
            <circle
              key={p.date}
              cx={x(i)}
              cy={y(p.actualKg)}
              r={2.6}
              className="fill-muted-foreground/45"
            />
          ),
        )}

        <path
          d={trendPath}
          fill="none"
          className="stroke-volt"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {projectedKg !== null ? (
          <line
            data-projection
            x1={x(points.length - 1)}
            y1={y(last.trendKg)}
            x2={x(span)}
            y2={y(projectedKg)}
            className="stroke-volt"
            strokeWidth={2}
            strokeDasharray="1.5 4.5"
            strokeLinecap="round"
            opacity={0.8}
          />
        ) : null}

        <text
          x={PADDING.left}
          y={height - 6}
          className="fill-muted-foreground text-[11px]"
        >
          {formatLongDate(points[0].date)}
        </text>
        {/* With a projection the last day ends where the trend does, and
            "+N days" takes the corner beyond it; on a short series there is
            no room between the two dates, so the last one is left out. */}
        {projectedKg === null || x(points.length - 1) - PADDING.left > 150 ? (
          <text
            x={projectedKg === null ? WIDTH - PADDING.right : x(points.length - 1)}
            y={height - 6}
            textAnchor="end"
            className="fill-muted-foreground text-[11px]"
          >
            {formatLongDate(last.date)}
          </text>
        ) : null}
        {projectedKg !== null ? (
          <text
            x={WIDTH - PADDING.right}
            y={height - 6}
            textAnchor="end"
            className="fill-muted-foreground text-[11px]"
          >
            +{ahead} days
          </text>
        ) : null}
      </svg>
      <figcaption className="text-muted-foreground mt-2 text-xs">
        In {unitLabel}. Targets follow the trend, never a single reading
        {projectedKg !== null ? "; the projection is an estimate at the current rate, not a promise" : ""}.
      </figcaption>
    </figure>
  );
}
