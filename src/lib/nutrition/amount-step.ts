/**
 * Changing an amount with − and + (CalDef 2.0 nutrition sheets).
 *
 * The figure is also a typed field, so it is read the way a phone types it
 * — "152,5" is 152.5 — and a step starts from what is typed, or from the
 * amount already logged when the field is empty. Nothing here makes a
 * calorie figure: the preview beside the stepper is the logged figure
 * scaled by the amount, which is how the server computes the new portion
 * too (grams and macros in proportion to the amount, `meal-template.ts`,
 * `updateEntryPortion`).
 *
 * Pure, so the arithmetic is tested on its own.
 */

/** What an amount is counted in. "times" is a Quick Add repeated (1 = same again). */
export type AmountUnit = "g" | "ml" | "serving" | "times";

/** 10 g or 10 ml at a time; half a serving. */
export function amountStep(unit: AmountUnit): number {
  return unit === "g" || unit === "ml" ? 10 : 0.5;
}

/** The largest amount the server accepts for one entry. */
export const MAX_AMOUNT = 100000;

/** A typed amount, comma or point; null for anything that is not a number above zero. */
export function parseAmount(text: string): number | null {
  const cleaned = text.trim().replace(",", ".");
  if (cleaned === "" || !/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 && value <= MAX_AMOUNT ? value : null;
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;

/**
 * One step up or down, from the typed amount — or from `fallback` when the
 * field holds nothing readable. Never below zero: zero is "left out" where
 * a sheet allows it, and the caller decides whether it does.
 */
export function stepAmount(
  text: string,
  fallback: number,
  unit: AmountUnit,
  direction: 1 | -1,
): number {
  const base = parseAmount(text) ?? fallback;
  const step = amountStep(unit);
  // Off the grid ("157 g"), the first step lands on it: 157 → 160 or 150.
  const onGrid = Math.abs(base / step - Math.round(base / step)) < 1e-9;
  const next = onGrid
    ? base + direction * step
    : (direction === 1 ? Math.ceil(base / step) : Math.floor(base / step)) * step;
  return Math.min(Math.max(round3(next), 0), MAX_AMOUNT);
}

/** "152.5", "2", "0.5" — as typed back into the field. */
export function formatAmount(value: number): string {
  return String(round3(value));
}

/**
 * A logged figure at another amount: in proportion, as the server will
 * compute it. Zero for a base amount that is not above zero.
 */
export function scaleFigure(figure: number, baseAmount: number, amount: number): number {
  if (!(baseAmount > 0) || !(amount >= 0)) return 0;
  return (figure * amount) / baseAmount;
}

/** How the amount is said beside the stepper. */
export function amountUnitWord(unit: AmountUnit, servingLabel: string | null, amount = 1): string {
  if (unit === "times") return amount === 1 ? "time" : "times";
  if (unit === "serving") return servingLabel?.trim() || (amount === 1 ? "serving" : "servings");
  return unit;
}
