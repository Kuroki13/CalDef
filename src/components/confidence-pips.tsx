/**
 * How far a figure can be trusted, as three small bars (CalDef 2.0 V3,
 * spec §11.3): exact fills three, strong two, estimated one, rough none.
 *
 * The count is the signal — not a colour — and the level is said in words
 * to a screen reader and in the title, so nothing depends on seeing bars.
 * `withLabel` writes the word beside them where there is room (the edit
 * sheet); a diary row carries the bars alone.
 */

import {
  CONFIDENCE_EXPLANATION,
  CONFIDENCE_LABEL,
  type Confidence,
} from "@/lib/nutrition/confidence";
import { cn } from "@/lib/utils";

export const CONFIDENCE_PIPS: Record<Confidence, number> = {
  rough: 0,
  estimated: 1,
  strong: 2,
  exact: 3,
};

export function ConfidencePips({
  level,
  withLabel = false,
  className,
}: {
  level: Confidence;
  withLabel?: boolean;
  className?: string;
}) {
  const filled = CONFIDENCE_PIPS[level];
  const name = `${CONFIDENCE_LABEL[level]} data`;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1.5 align-[-1px]", className)}
      title={`${name}: ${CONFIDENCE_EXPLANATION[level]}`}
    >
      <span
        role="img"
        aria-label={withLabel ? undefined : `${name}.`}
        aria-hidden={withLabel || undefined}
        className="inline-flex gap-[2px]"
      >
        {[0, 1, 2].map((i) => (
          <i
            key={i}
            className={cn(
              "block h-2.5 w-[3.5px] rounded-[1px]",
              i < filled ? "bg-muted-foreground" : "ring-planned ring-[1.2px] ring-inset",
            )}
          />
        ))}
      </span>
      {withLabel ? <span>{name}</span> : null}
    </span>
  );
}
