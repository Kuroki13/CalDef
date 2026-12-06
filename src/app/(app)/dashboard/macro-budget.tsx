/**
 * What is left of today — the figures the slab carries.
 *
 * Calories and protein are not the same kind of number and are deliberately
 * not worded as though they were. On a cut, calories are a **ceiling** you
 * stay under — "left" is headroom, and running out is the normal end of a
 * good day. Protein is a **floor** you have to reach — what remains is a
 * shortfall, and ending the day with some remaining is the failure. So
 * calories count down ("left"), protein counts up ("to go", then "Target
 * met"), and protein alone gets the volt bar: it is the one macro a day on
 * a cut is judged by.
 *
 * Going over is stated, not shouted. A day at 2 300 against 2 200 is a fact
 * about a day, not an emergency, and colouring it like an error trains
 * someone to stop reading the screen.
 *
 * These are written to sit on the slab (`Slab` in page-header.tsx): light
 * text on ink.
 */

import { SlabBar } from "@/components/page-header";

export type MacroFigures = {
  consumed: number;
  target: number;
};

/**
 * Three states, not two. A full bar means both "reached" and "over", so the
 * words carry the difference — and on the slab an over-target bar turns to
 * the warning colour with a notch where the target was, so the two never
 * look alike even at a glance. Within 2% either way counts as reached: the
 * last mouthful is not news.
 */
export type BudgetState = "under" | "reached" | "over";

export function budgetState(consumed: number, target: number): BudgetState {
  if (target <= 0) return "under";
  const ratio = consumed / target;
  if (ratio > 1.02) return "over";
  if (ratio >= 0.98) return "reached";
  return "under";
}

/** The kcal bar, which says "over" by colour and by shape. */
export function CalorieBar({ consumed, target, className }: MacroFigures & { className?: string }) {
  const state = budgetState(consumed, target);
  if (state !== "over") {
    return (
      <SlabBar
        value={pct(consumed, target)}
        tone="volt"
        className={className}
        label={state === "reached" ? "Calories: target reached" : "Calories eaten against the target"}
      />
    );
  }
  // Over: the bar is scaled to what was eaten, the target is a notch in it,
  // and the part past the notch is the warning colour.
  const at = (target / consumed) * 100;
  return (
    <div
      role="img"
      aria-label={`Calories: ${Math.round(consumed - target)} kcal over the target`}
      className={`bg-slab-line relative overflow-hidden rounded-full ${className ?? ""}`}
    >
      <div className="bg-volt absolute inset-y-0 left-0" style={{ width: `${at}%` }} />
      <div className="bg-warning absolute inset-y-0 right-0" style={{ left: `${at}%` }} />
      <div className="bg-slab absolute inset-y-0 w-0.5" style={{ left: `${at}%` }} />
    </div>
  );
}

function pct(consumed: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(Math.max((consumed / target) * 100, 0), 100);
}

/**
 * The headline: one number, as large as the screen allows, and the words
 * that say what it is.
 */
export function CalorieBudget({
  consumed,
  target,
  label,
  compact = false,
  day = "today",
}: MacroFigures & {
  label: string;
  /** Which day the figure is about; the diary shows other days too. */
  day?: "today" | "that day";
  /** A smaller figure, where the screen has a list to get to. */
  compact?: boolean;
}) {
  const left = Math.round(target - consumed);
  const state = budgetState(consumed, target);
  const over = left < 0;

  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className="mt-3 flex items-end gap-3">
        <span
          className={
            compact
              ? "figure text-7xl leading-[0.8]"
              : "figure text-[6.75rem] leading-[0.8] lg:text-[9rem]"
          }
        >
          {Math.abs(left)}
        </span>
        <span className="text-slab-muted pb-1 text-sm leading-tight">
          {over ? "kcal over" : "kcal left"}
          <br />
          {day}
        </span>
      </p>
      <CalorieBar consumed={consumed} target={target} className="mt-5 h-2" />
      <p className="text-slab-muted mt-2 flex justify-between text-xs tabular-nums">
        <span>{Math.round(consumed)} / {Math.round(target)} kcal</span>
        <span className={state === "under" ? "" : "text-slab-foreground font-semibold"}>
          {state === "over"
            ? `Over target by ${Math.abs(left)} kcal`
            : state === "reached"
              ? "Target reached"
              : `${Math.round(pct(consumed, target))}%`}
        </span>
      </p>
    </div>
  );
}

function MacroCell({
  name,
  figures,
  tone,
  status,
}: {
  name: string;
  figures: MacroFigures;
  tone: "volt" | "plain";
  status: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow">{name}</dt>
      <dd>
        <p className="mt-1 whitespace-nowrap">
          <span className="figure text-3xl">{Math.round(figures.consumed)}</span>
          <span className="text-slab-muted text-xs"> / {Math.round(figures.target)} g</span>
        </p>
        <SlabBar
          value={pct(figures.consumed, figures.target)}
          tone={tone}
          className="mt-2 h-1"
          label={`${name} eaten against the target`}
        />
        <p className="text-slab-muted mt-1.5 text-xs tabular-nums">{status}</p>
      </dd>
    </div>
  );
}

/**
 * Protein, as a floor rather than a ceiling: counted up, and said plainly
 * when it has been reached.
 */
export function ProteinFloor({ consumed, target }: MacroFigures) {
  const short = Math.round(target - consumed);
  const met = short <= 0;

  return (
    <MacroCell
      name="Protein"
      figures={{ consumed, target }}
      tone="volt"
      status={
        met
          ? `Target met${short < 0 ? ` — ${Math.abs(short)} g over` : ""}.`
          : `${short} g to go.`
      }
    />
  );
}

/** Carbs and fat: present, secondary, and never alarming. */
export function MacroRemainder({
  carbs,
  fat,
}: {
  carbs: MacroFigures;
  fat: MacroFigures;
}) {
  return (
    <>
      {[
        { name: "Carbs", figures: carbs },
        { name: "Fat", figures: fat },
      ].map(({ name, figures }) => {
        const left = Math.round(figures.target - figures.consumed);
        return (
          <MacroCell
            key={name}
            name={name}
            figures={figures}
            tone="plain"
            status={left < 0 ? `${Math.abs(left)} g over` : `${left} g left`}
          />
        );
      })}
    </>
  );
}

/**
 * Today's balance card (CalDef 2.0 V3): what has been eaten, large, and
 * what is left — or how far over — beside it, then the bar with the target
 * marked on it. The three budget states keep their own words, the over
 * state its warning colour and notch.
 */
export function TodayEnergy({
  consumed,
  target,
  mealsLogged,
  mealCount,
  eyebrow = "Energy today",
}: MacroFigures & {
  mealsLogged: number;
  mealCount: number;
  /** "Energy today" on Today; the diary names the day it shows. */
  eyebrow?: string;
}) {
  const left = Math.round(target - consumed);
  const state = budgetState(consumed, target);

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{eyebrow}</p>
          <p className="mt-1.5 flex items-baseline gap-2">
            <span className="figure text-[3.5rem] font-extralight tracking-[-0.045em]">
              {Math.round(consumed)}
            </span>
            <span className="text-slab-muted text-sm">kcal eaten</span>
          </p>
        </div>
        <div className="shrink-0 pb-0.5 text-right">
          <p
            className={
              state === "over"
                ? "figure text-warning text-2xl"
                : "figure text-2xl"
            }
          >
            {Math.abs(left)}
          </p>
          <p className="eyebrow mt-1">
            {state === "over" ? "kcal over" : state === "reached" ? "Target reached" : "kcal left"}
          </p>
        </div>
      </div>
      <div className="relative mt-4">
        <CalorieBar consumed={consumed} target={target} className="h-1.5" />
        {/* Where the target is, while the bar has not passed it. Over, the
            notch inside the bar marks it instead. */}
        {state === "over" ? null : (
          <span aria-hidden className="bg-slab-foreground absolute -top-1 right-0 -bottom-1 w-0.5 rounded-full" />
        )}
      </div>
      <p className="text-slab-muted mt-2 flex justify-between gap-3 text-[0.8125rem] tabular-nums">
        <span>
          {mealsLogged} of {mealCount} meals logged
        </span>
        <span>Target {Math.round(target)} kcal</span>
      </p>
    </div>
  );
}

/** Protein on the balance card: counted up to its floor, said when met. */
export function TodayProtein({ consumed, target }: MacroFigures) {
  const short = Math.round(target - consumed);
  return (
    <div className="min-w-0">
      <p className="eyebrow">Protein</p>
      <p className="mt-1 whitespace-nowrap">
        <span className="figure text-[1.375rem]">{Math.round(consumed)}</span>
        <span className="text-slab-muted text-[0.8125rem]"> of {Math.round(target)} g</span>
      </p>
      <SlabBar
        value={pct(consumed, target)}
        tone="volt"
        className="mt-2 h-1.5"
        label="Protein eaten against the target"
      />
      <p className="text-slab-muted mt-1.5 text-[0.8125rem] tabular-nums">
        {short <= 0 ? "Target met" : `${short} g to go`}
      </p>
    </div>
  );
}


/**
 * The diary's three macros (CalDef 2.0 V3): each eaten "of" its target in
 * grams, with a short bar — protein's in the action colour, because it is
 * the floor a day on a cut is judged by; carbs and fat neutral.
 */
export function DayMacros({
  protein,
  carbs,
  fat,
}: {
  protein: MacroFigures;
  carbs: MacroFigures;
  fat: MacroFigures;
}) {
  return (
    <dl className="grid grid-cols-3 gap-3">
      {(
        [
          ["Protein", protein, "volt"],
          ["Carbs", carbs, "plain"],
          ["Fat", fat, "plain"],
        ] as const
      ).map(([name, figures, tone]) => (
        <div key={name} className="min-w-0">
          <dt className="eyebrow">{name}</dt>
          <dd className="mt-1 whitespace-nowrap tabular-nums">
            <span className="text-[0.9375rem] font-semibold">{Math.round(figures.consumed)}</span>
            <span className="text-slab-muted text-[0.8125rem]"> / {Math.round(figures.target)} g</span>
          </dd>
          <dd>
            <SlabBar
              value={pct(figures.consumed, figures.target)}
              tone={tone}
              className="mt-1.5 h-1"
              label={`${name} eaten against the target`}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
