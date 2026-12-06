"use client";

/**
 * "Log again" (spec §12E). Copying a meal from the day before is the
 * diary's meal sheet now (`diary/meal-suggestion.tsx`), on the same action.
 *
 * It posts to the action which re-logs through the ordinary paths
 * (`lib/repeat.ts`), so the form never carries a calorie figure.
 *
 * Duplicate submissions are prevented twice over: the submit button disables
 * while the request is in flight (ARCHITECTURE invariant 11), and once it has
 * succeeded the form is replaced by what was added, with no button left to
 * press again. Repeating it on purpose means opening it afresh.
 */

import { useKeyedAction } from "@/components/use-keyed-action";
import {
  repeatEntriesAction,
  type RepeatState,
} from "@/app/(app)/diary/repeat-actions";
import { PendingButton } from "@/components/pending-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DiaryEntry, MealType } from "@/lib/diary";

/** What the amount is counted in, for the label beside it. */
function unitWord(
  entry: Pick<DiaryEntry, "unit" | "servingLabel"> & { isEstimate?: boolean },
): string {
  // An estimate is repeated as a multiple of itself: 1 is the same again.
  if (entry.isEstimate) return "times";
  if (entry.unit === "serving") return entry.servingLabel?.trim() || "servings";
  return entry.unit;
}

function Done({ state }: { state: RepeatState }) {
  return (
    <Alert>
      <AlertDescription>{state.notice}</AlertDescription>
    </Alert>
  );
}

function Failure({ state }: { state: RepeatState }) {
  return state.error ? (
    <Alert variant="destructive">
      <AlertDescription>{state.error}</AlertDescription>
    </Alert>
  ) : null;
}

/** One entry, again — on any day, into any meal, in whatever amount. */
export function LogAgainForm({
  entry,
  mealTypes,
  defaultDate,
}: {
  entry: DiaryEntry;
  mealTypes: MealType[];
  /** Today, normally: you repeat a food because you are eating it now. */
  defaultDate: string;
}) {
  const [state, formAction, , operationKey] = useKeyedAction<RepeatState>(repeatEntriesAction, {});

  if (state.ok) return <Done state={state} />;

  const id = `again-${entry.id}`;
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="clientToken" value={operationKey} />
      <Failure state={state} />
      <input type="hidden" name="includeAll" value="true" />
      <input type="hidden" name="entryId" value={entry.id} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`${id}-amount`} className="text-xs">
            Amount <span className="text-muted-foreground">({unitWord(entry)})</span>
          </Label>
          <Input
            id={`${id}-amount`}
            name="amount"
            type="number"
            inputMode="decimal"
            step="any"
            min="0.01"
            required
            defaultValue={entry.amount}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-date`} className="text-xs">
            Day
          </Label>
          <Input
            id={`${id}-date`}
            name="logDate"
            type="date"
            required
            defaultValue={defaultDate}
          />
        </div>
        <div className="col-span-2 space-y-1 sm:col-span-1">
          <Label htmlFor={`${id}-meal`} className="text-xs">
            Meal
          </Label>
          <Select name="mealTypeId" defaultValue={String(entry.meal_type_id)}>
            <SelectTrigger id={`${id}-meal`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {mealTypes.map((meal) => (
                <SelectItem key={meal.id} value={String(meal.id)}>
                  {meal.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <PendingButton type="submit" size="sm" pendingLabel="Adding…">
        Log {entry.foodName} again
      </PendingButton>
    </form>
  );
}
