"use client";

/**
 * Usuals first (CalDef 2.0, V3): a meal not logged yet offers the meal the
 * user usually has there — a saved meal they set for this meal — and what
 * they had there the day before, each one tap from a confirmation sheet.
 *
 * Built only from data that exists (saved meals, the previous day's
 * entries); nothing is guessed. The sheet lists the foods with an amount
 * each, adjustable, and a total; nothing is written until "Add this meal".
 * The write goes through the paths those forms already use — a saved meal
 * logged with this time's changes (§12F), entries repeated (§12E) — under
 * one operation key, so a double tap or a retry adds the meal once
 * (ARCHITECTURE invariant 27). Each food is recomputed by the server from
 * its own data; the preview here is the logged figure scaled by the amount.
 */

import { useState } from "react";
import { toast } from "sonner";

import { repeatEntriesAction, type RepeatState } from "@/app/(app)/diary/repeat-actions";
import { logSavedMealAction } from "@/app/(app)/recipes/actions";
import { ConfidencePips } from "@/components/confidence-pips";
import { AmountStepper } from "@/components/nutrition/amount-stepper";
import { PendingButton } from "@/components/pending-button";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useKeyedAction } from "@/components/use-keyed-action";
import {
  type AmountUnit,
  amountUnitWord,
  formatAmount,
  parseAmount,
  scaleFigure,
} from "@/lib/nutrition/amount-step";
import type { Confidence } from "@/lib/nutrition/confidence";
import { cn } from "@/lib/utils";

export type SuggestionItem = {
  /** The saved meal's item id, or the entry id being repeated. */
  id: number;
  name: string;
  amount: number;
  unit: AmountUnit;
  servingLabel: string | null;
  kcal: number;
  protein_g: number;
  confidence?: Confidence;
};

export type MealSuggestion =
  | { kind: "usual"; savedMealId: number; name: string; items: SuggestionItem[] }
  /** `when` reads after "Same as": "yesterday", "on Mon 16 Nov". */
  | { kind: "previous"; when: string; items: SuggestionItem[] };

const totalKcal = (items: SuggestionItem[]) => items.reduce((sum, item) => sum + item.kcal, 0);
const foods = (n: number) => `${n} ${n === 1 ? "food" : "foods"}`;

function suggestionTitle(suggestion: MealSuggestion, mealName: string): string {
  return suggestion.kind === "usual"
    ? `Your usual: ${suggestion.name}`
    : `${mealName}, same as ${suggestion.when}`;
}

/**
 * The dashed "Not logged yet" card of an empty meal, with its usuals —
 * or, under a meal that has entries, the day before as one quiet line.
 */
export function MealSuggestions({
  mealId,
  mealName,
  logDate,
  dayLabel,
  suggestions,
  empty,
}: {
  mealId: number;
  mealName: string;
  logDate: string;
  dayLabel: string;
  suggestions: MealSuggestion[];
  /** Nothing logged in this meal yet. */
  empty: boolean;
}) {
  // The suggestion itself is kept, not its place in the list: once the meal
  // is added the list changes (the usual is no longer offered), and the
  // sheet must not slide onto another suggestion. `round` gives every
  // opening a fresh form and a fresh operation key.
  const [open, setOpen] = useState<{ suggestion: MealSuggestion; round: number } | null>(null);
  const [round, setRound] = useState(0);
  const show = (suggestion: MealSuggestion) => {
    setRound((r) => r + 1);
    setOpen({ suggestion, round: round + 1 });
  };

  const sheet = (
    <Sheet open={open !== null} onOpenChange={(value) => (value ? null : setOpen(null))}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))] data-[side=bottom]:h-auto"
      >
        <div aria-hidden className="bg-border mx-auto mt-1 h-1 w-10 rounded-full" />
        {open ? (
          <MealSheetBody
            key={open.round}
            suggestion={open.suggestion}
            mealId={mealId}
            mealName={mealName}
            logDate={logDate}
            dayLabel={dayLabel}
            onDone={() => setOpen(null)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );

  // The sheet stays at one place in the tree whichever way the meal is
  // shown, so adding the meal (which turns the card into a line) does not
  // remount it mid-answer.
  if (!empty) {
    const previous = suggestions.find((s) => s.kind === "previous");
    return (
      <>
        {previous && previous.kind === "previous" ? (
          <button
            type="button"
            onClick={() => show(previous)}
            className="text-muted-foreground hover:text-foreground mt-1.5 min-h-10 px-1 text-left text-[0.8125rem] underline underline-offset-2"
          >
            {`Same as ${previous.when}? ${foods(previous.items.length)}, ${Math.round(totalKcal(previous.items))} kcal`}
          </button>
        ) : null}
        {sheet}
      </>
    );
  }

  return (
    <>
    <div className="border-border mt-2 rounded-2xl border-[1.5px] border-dashed p-3.5">
      <p className="text-muted-foreground text-sm">Not logged yet</p>
      {suggestions.map((suggestion) => (
        <div key={suggestion.kind === "usual" ? `u${suggestion.savedMealId}` : "previous"} className="mt-2.5 flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.9375rem] font-semibold">
              {suggestion.kind === "usual" ? `Usual: ${suggestion.name}` : `Same as ${suggestion.when}`}
            </span>
            <span className="text-muted-foreground block text-[0.8125rem] tabular-nums">
              {foods(suggestion.items.length)} · {Math.round(totalKcal(suggestion.items))} kcal
            </span>
          </span>
          <Button
            type="button"
            variant="secondary"
            className="text-volt min-h-11 shrink-0 rounded-full px-4"
            aria-label={`Add this meal: ${suggestionTitle(suggestion, mealName)}`}
            onClick={() => show(suggestion)}
          >
            Add this meal
          </Button>
        </div>
      ))}
    </div>
    {sheet}
    </>
  );
}

function MealSheetBody({
  suggestion,
  mealId,
  mealName,
  logDate,
  dayLabel,
  onDone,
}: {
  suggestion: MealSuggestion;
  mealId: number;
  mealName: string;
  logDate: string;
  dayLabel: string;
  onDone: () => void;
}) {
  const usual = suggestion.kind === "usual";
  // Both answer { ok, notice } or { error }. Added: the sheet closes as the
  // answer arrives — not on a later render, which the diary's refresh
  // (this meal now has entries) may replace first.
  const [state, formAction, pending, operationKey] = useKeyedAction<RepeatState>(
    async (previous, form) => {
      const answer = await (usual ? logSavedMealAction : repeatEntriesAction)(previous, form);
      if (answer.ok) {
        onDone();
        toast.success(`${mealName} added · ${dayLabel}`);
      }
      return answer;
    },
    {},
  );
  const [texts, setTexts] = useState(() => suggestion.items.map((item) => formatAmount(item.amount)));

  const rows = suggestion.items.map((item, index) => {
    const text = texts[index];
    const typed = parseAmount(text);
    // An emptied field, or zero, leaves the food out of this meal.
    const leftOut = text.trim() === "" || Number(text.replace(",", ".")) === 0;
    const amount = leftOut ? 0 : typed;
    return {
      item,
      text,
      amount,
      leftOut,
      invalid: !leftOut && typed === null,
      kcal: amount === null ? 0 : scaleFigure(item.kcal, item.amount, amount),
    };
  });
  const included = rows.filter((row) => !row.leftOut);
  const invalid = rows.some((row) => row.invalid);
  const total = rows.reduce((sum, row) => sum + row.kcal, 0);
  const all = included.length === rows.length;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="clientToken" value={operationKey} />
      <input type="hidden" name="logDate" value={logDate} />
      <input type="hidden" name="mealTypeId" value={mealId} />
      {suggestion.kind === "usual" ? (
        <input type="hidden" name="savedMealId" value={suggestion.savedMealId} />
      ) : null}

      <SheetHeader className="px-0 pb-0 text-left">
        <p className="eyebrow text-muted-foreground">
          {mealName} · {dayLabel}
        </p>
        <SheetTitle className="text-[1.375rem] leading-tight font-semibold">
          {suggestionTitle(suggestion, mealName)}
        </SheetTitle>
        <SheetDescription className="text-[0.8125rem]">
          Change any amount first; 0 leaves a food out this time
          {usual ? ", and the saved meal stays as it is" : ""}. Nothing is written until you add the
          meal.
        </SheetDescription>
      </SheetHeader>

      <ul className="divide-border divide-y">
        {rows.map((row, index) => {
          const { item } = row;
          const idName = usual ? "itemId" : "entryId";
          return (
            <li
              key={item.id}
              className={cn("flex min-h-16 items-center gap-2.5 py-2", row.leftOut && "opacity-60")}
            >
              <input type="hidden" name={idName} value={item.id} />
              {/* A left-out row still sends an amount, so rows stay paired by position. */}
              <input
                type="hidden"
                name="amount"
                value={row.amount && row.amount > 0 ? String(row.amount) : String(item.amount)}
              />
              {row.leftOut ? null : <input type="hidden" name="include" value={item.id} />}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[0.9375rem] leading-tight font-medium">{item.name}</span>
                <span className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-xs">
                  {item.confidence ? <ConfidencePips level={item.confidence} /> : null}
                  {row.leftOut ? "Left out" : null}
                </span>
              </span>
              <AmountStepper
                id={`meal-${mealId}-${item.id}`}
                size="sm"
                value={row.text}
                fallback={item.amount}
                unit={item.unit}
                unitWord={amountUnitWord(item.unit, item.servingLabel, row.amount ?? item.amount)}
                label={`Amount of ${item.name}`}
                allowZero
                invalid={row.invalid}
                onChange={(value) =>
                  setTexts((current) => current.map((t, i) => (i === index ? value : t)))
                }
              />
              <span className="w-14 shrink-0 text-right tabular-nums">
                <span className="text-[0.9375rem] font-semibold">{Math.round(row.kcal)}</span>
                <span className="text-muted-foreground block text-[0.6875rem] leading-none">kcal</span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="flex items-baseline justify-between px-1">
        <span className="text-muted-foreground text-sm">
          {all ? "Total" : `Total · ${included.length} of ${rows.length} foods`}
        </span>
        <span className="figure text-[1.375rem] font-light">{Math.round(total)} kcal</span>
      </p>

      {state.error ? (
        <p role="alert" className="bg-destructive/10 text-destructive rounded-2xl p-3 text-sm">
          {state.error}
        </p>
      ) : null}

      <PendingButton
        type="submit"
        variant="volt"
        size="lg"
        pending={pending}
        pendingLabel={`Adding ${foods(included.length)}…`}
        disabled={included.length === 0 || invalid}
        className="h-14 w-full rounded-2xl text-base"
      >
        {state.error
          ? "Try again"
          : included.length === 0
            ? "Nothing to add"
            : all
              ? `Add this meal · ${Math.round(total)} kcal`
              : `Add ${foods(included.length)} · ${Math.round(total)} kcal`}
      </PendingButton>
    </form>
  );
}
