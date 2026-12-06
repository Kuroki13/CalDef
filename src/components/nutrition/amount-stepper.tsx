"use client";

/**
 * An amount with − and + on either side, whose figure is also a typed field
 * (comma accepted). Large in the entry sheet, where the amount is the
 * thing being changed; small in a meal's rows, where several sit together.
 */

import { Minus, Plus } from "lucide-react";

import {
  type AmountUnit,
  amountStep,
  formatAmount,
  stepAmount,
} from "@/lib/nutrition/amount-step";
import { cn } from "@/lib/utils";

export function AmountStepper({
  id,
  value,
  fallback,
  unit,
  unitWord,
  label,
  size = "lg",
  allowZero = false,
  invalid = false,
  onChange,
}: {
  id: string;
  /** What the field holds, as typed. */
  value: string;
  /** The amount a step starts from when the field holds nothing readable. */
  fallback: number;
  unit: AmountUnit;
  /** "g", "1 pot", "servings" — said beside the figure and on the buttons. */
  unitWord: string;
  /** The accessible name of the field, e.g. "Amount of Skyr". */
  label: string;
  size?: "lg" | "sm";
  /** Whether − may reach zero: a meal's item can be left out, an entry cannot. */
  allowZero?: boolean;
  invalid?: boolean;
  onChange: (value: string) => void;
}) {
  const step = amountStep(unit);
  const stepWord = unit === "g" || unit === "ml" ? `${step} ${unit}` : `${step}`;
  const go = (direction: 1 | -1) => {
    const next = stepAmount(value, fallback, unit, direction);
    // Below the last step there is nothing to go to: the amount stays.
    if (next <= 0 && !allowZero) return;
    onChange(formatAmount(next));
  };
  const lg = size === "lg";

  return (
    <div
      className={cn(
        "bg-muted grid shrink-0 items-stretch",
        lg
          ? "h-[4.25rem] grid-cols-[3.25rem_1fr_3.25rem] rounded-[1.125rem]"
          : "h-11 w-[9.25rem] grid-cols-[2.25rem_1fr_2.25rem] rounded-xl",
        invalid && "ring-destructive ring-2",
      )}
    >
      <button
        type="button"
        aria-label={`${stepWord} less`}
        onClick={() => go(-1)}
        className={cn(
          "text-muted-foreground active:bg-volt-soft flex items-center justify-center",
          lg ? "rounded-[1.125rem]" : "rounded-xl",
        )}
      >
        <Minus className={lg ? "size-[1.375rem]" : "size-4"} aria-hidden />
      </button>
      <label htmlFor={id} className="flex min-w-0 items-baseline justify-center gap-1 self-center">
        <span className="sr-only">{label}</span>
        <input
          id={id}
          value={value}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          // Large: as wide as the figure, so it sits centred with its unit.
          // Small: one width, so a meal's rows line up.
          style={lg ? { width: `${Math.max(value.length, 1) + 0.5}ch` } : undefined}
          className={cn(
            "figure focus:ring-volt min-w-[2ch] rounded-md bg-transparent text-right outline-none focus:ring-2",
            lg ? "max-w-[7ch] text-[2rem] font-light" : "w-[5ch] text-base font-semibold",
          )}
        />
        <span
          aria-hidden
          className={cn("text-muted-foreground truncate", lg ? "max-w-[9rem] text-sm" : "max-w-[4.5rem] text-xs")}
        >
          {unitWord}
        </span>
      </label>
      <button
        type="button"
        aria-label={`${stepWord} more`}
        onClick={() => go(1)}
        className={cn(
          "text-muted-foreground active:bg-volt-soft flex items-center justify-center",
          lg ? "rounded-[1.125rem]" : "rounded-xl",
        )}
      >
        <Plus className={lg ? "size-[1.375rem]" : "size-4"} aria-hidden />
      </button>
    </div>
  );
}
