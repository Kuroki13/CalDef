"use client";

/**
 * One food in the diary, and the sheet it opens (CalDef 2.0, V3).
 *
 * The row is one line to read: the food, how far its figures can be trusted
 * (pips), the portion and its protein, and the calories in their own
 * column. A tap opens the entry's sheet — amount first, because changing
 * the amount is what a logged food most often needs; the food and where its
 * figures come from shown above it, so nothing has to be searched again.
 * Everything else that can be done to an entry (log again, amend in words,
 * star, remove) sits below the amount.
 */

import { MessageCircle, Repeat, Star, Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  deleteEntry,
  updateEntryAmount,
  type DiaryActionState,
} from "@/app/(app)/diary/actions";
import { applyCorrection, type AiLogState } from "@/app/(app)/diary/ai-actions";
import { toggleFavoriteAction } from "@/app/(app)/recipes/actions";
import { ConfidencePips } from "@/components/confidence-pips";
import { AmountStepper } from "@/components/nutrition/amount-stepper";
import { PendingButton } from "@/components/pending-button";
import { LogAgainForm } from "@/components/repeat-forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { DiaryEntry, MealType } from "@/lib/diary";
import {
  amountUnitWord,
  formatAmount,
  parseAmount,
  scaleFigure,
} from "@/lib/nutrition/amount-step";
import { CONFIDENCE_EXPLANATION } from "@/lib/nutrition/confidence";
import { portionText } from "@/lib/nutrition/units";
import { cn } from "@/lib/utils";

/** The line under a food's name: where it is from and how much of it. */
function portionLine(entry: DiaryEntry): string {
  if (entry.isEstimate) return "Your estimate";
  return `${entry.foodBrand ? `${entry.foodBrand} · ` : ""}${portionText(
    entry.amount,
    entry.unit,
    entry.grams,
    entry.servingLabel,
  )}`;
}

const oneDecimal = (value: number) => (Math.round(value * 10) / 10).toString();

export function EntryRow({
  entry,
  aiEnabled,
  mealTypes = [],
  today,
  mealName,
  dayLabel,
  isNew = false,
}: {
  entry: DiaryEntry;
  /** The assistant's amend box is a shortcut; the amount above always works. */
  aiEnabled: boolean;
  /** For "Log again"; without them the control is not offered. */
  mealTypes?: MealType[];
  today?: string;
  /** Where the entry is — said at the top of its sheet. */
  mealName?: string;
  dayLabel?: string;
  /** Just added: marked, and brought into view, so it is seen where it went. */
  isNew?: boolean;
}) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!isNew) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [isNew]);

  // `round` remounts the sheet's body on every opening, so a draft left
  // half-typed last time is not what the next opening shows.
  const [sheet, setSheet] = useState({ open: false, round: 0 });

  return (
    <li ref={row} className="-mx-4 px-4" data-new={isNew || undefined}>
      <button
        type="button"
        onClick={() => setSheet((s) => ({ open: true, round: s.round + 1 }))}
        aria-haspopup="dialog"
        aria-label={`${entry.foodName}, ${Math.round(entry.kcal)} kcal — open to change`}
        className="flex min-h-[3.875rem] w-full items-center gap-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.96875rem] font-medium">{entry.foodName}</span>
          <span className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-[0.8125rem] tabular-nums">
            <ConfidencePips level={entry.confidence} />
            <span className={cn("truncate", entry.isEstimate && "text-foreground font-medium")}>
              {portionLine(entry)} · {oneDecimal(entry.protein_g)} g protein
            </span>
          </span>
        </span>
        <span className="shrink-0 text-right whitespace-nowrap">
          <span className="figure text-[1.375rem]">{Math.round(entry.kcal)}</span>
          <span className="text-muted-foreground block text-[0.6875rem] leading-none">kcal</span>
        </span>
      </button>

      <Sheet open={sheet.open} onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))] data-[side=bottom]:h-auto"
        >
          <div aria-hidden className="bg-border mx-auto mt-1 h-1 w-10 rounded-full" />
          {sheet.open ? (
            <EntrySheetBody
              key={sheet.round}
              entry={entry}
              aiEnabled={aiEnabled}
              mealTypes={mealTypes}
              today={today}
              where={[mealName, dayLabel].filter(Boolean).join(" · ")}
              onDone={() => setSheet((s) => ({ ...s, open: false }))}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </li>
  );
}

function EntrySheetBody({
  entry,
  aiEnabled,
  mealTypes,
  today,
  where,
  onDone,
}: {
  entry: DiaryEntry;
  aiEnabled: boolean;
  mealTypes: MealType[];
  today?: string;
  where: string;
  onDone: () => void;
}) {
  const [text, setText] = useState(formatAmount(entry.amount));
  const [more, setMore] = useState<"again" | "words" | "remove" | null>(null);
  const [state, formAction, pending] = useActionState<DiaryActionState, FormData>(
    updateEntryAmount,
    {},
  );

  // A saved amount closes the sheet. Tracked during render, compared by
  // identity: every submission returns a new state object.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.ok) {
      onDone();
      toast.success(`Saved · ${entry.foodName}`);
    }
  }

  const amount = parseAmount(text);
  const changed = amount !== null && amount !== entry.amount;
  const shownAmount = amount ?? entry.amount;
  const kcal = scaleFigure(entry.kcal, entry.amount, shownAmount);
  const protein = scaleFigure(entry.protein_g, entry.amount, shownAmount);
  const unit = entry.unit;

  return (
    <div className="space-y-4">
      <SheetHeader className="px-0 pb-0 text-left">
        {where ? <p className="eyebrow text-muted-foreground">{where}</p> : null}
        <SheetTitle className="line-clamp-2 text-[1.375rem] leading-tight font-semibold">
          {entry.foodName}
        </SheetTitle>
        <SheetDescription asChild>
          <div className="text-muted-foreground space-y-1.5 text-[0.8125rem]">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <ConfidencePips level={entry.confidence} withLabel className="text-foreground font-medium" />
              <span>{portionLine(entry)}</span>
            </p>
            <p>{entry.estimationNote ?? CONFIDENCE_EXPLANATION[entry.confidence]}</p>
          </div>
        </SheetDescription>
      </SheetHeader>

      {entry.isEstimate ? (
        <p className="bg-muted rounded-2xl p-3.5 text-sm">
          Your own figures, attached to no food: {Math.round(entry.kcal)} kcal,{" "}
          {oneDecimal(entry.protein_g)} g protein. To change them, remove this entry and add the
          new figures with Quick Add.
        </p>
      ) : (
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="entryId" value={entry.id} />
          <input type="hidden" name="amount" value={amount === null ? "" : String(amount)} />
          <AmountStepper
            id={`entry-${entry.id}-amount`}
            value={text}
            fallback={entry.amount}
            unit={unit}
            unitWord={amountUnitWord(unit, entry.servingLabel, shownAmount)}
            label={`Amount of ${entry.foodName}`}
            invalid={amount === null}
            onChange={setText}
          />
          <p className="flex items-baseline justify-between gap-3 px-1 tabular-nums">
            <span className="text-muted-foreground text-sm">
              {amount === null ? "Enter an amount above zero" : changed ? "New amount" : "As logged"}
            </span>
            <span>
              <span className="figure text-[1.375rem] font-light">{Math.round(kcal)}</span>
              <span className="text-muted-foreground text-sm"> kcal · {oneDecimal(protein)} g protein</span>
            </span>
          </p>
          {state.error ? (
            <p role="alert" className="text-destructive text-sm">
              {state.error}
            </p>
          ) : null}
          <PendingButton
            type="submit"
            variant="volt"
            size="lg"
            pending={pending}
            pendingLabel="Saving…"
            disabled={!changed}
            className="h-14 w-full rounded-2xl text-base"
          >
            {changed ? `Save · ${Math.round(kcal)} kcal` : "Save"}
          </PendingButton>
        </form>
      )}

      <div className="grid grid-cols-2 gap-2">
        {today && mealTypes.length > 0 ? (
          <Button
            type="button"
            variant="secondary"
            className="min-h-11 rounded-full"
            aria-expanded={more === "again"}
            onClick={() => setMore(more === "again" ? null : "again")}
          >
            <Repeat aria-hidden /> Log again
          </Button>
        ) : null}
        {aiEnabled && entry.foodId !== null ? (
          <Button
            type="button"
            variant="secondary"
            className="min-h-11 rounded-full"
            aria-expanded={more === "words"}
            aria-label={`Amend ${entry.foodName} in words`}
            onClick={() => setMore(more === "words" ? null : "words")}
          >
            <MessageCircle aria-hidden /> In words
          </Button>
        ) : null}
        {/* A recipe entry has no single food, so there is nothing to star. */}
        {entry.foodId !== null ? (
          <form action={toggleFavoriteAction} className="contents">
            <input type="hidden" name="foodId" value={entry.foodId} />
            <input type="hidden" name="favorite" value={String(entry.isFavorite)} />
            <PendingButton
              type="submit"
              variant="secondary"
              className="min-h-11 rounded-full"
              aria-label={entry.isFavorite ? `Unstar ${entry.foodName}` : `Star ${entry.foodName}`}
              aria-pressed={entry.isFavorite}
            >
              <Star aria-hidden className={entry.isFavorite ? "fill-current" : ""} />
              {entry.isFavorite ? "Starred" : "Star"}
            </PendingButton>
          </form>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          className="text-destructive min-h-11 rounded-full"
          aria-expanded={more === "remove"}
          aria-label={`Remove ${entry.foodName}`}
          onClick={() => setMore(more === "remove" ? null : "remove")}
        >
          <Trash2 aria-hidden /> Remove
        </Button>
      </div>

      {more === "remove" ? (
        <form
          action={deleteEntry}
          className="border-destructive/40 flex items-center gap-3 rounded-2xl border p-3"
        >
          <input type="hidden" name="entryId" value={entry.id} />
          <p className="min-w-0 flex-1 text-sm">
            Remove {entry.foodName} from {where || "the diary"}?
          </p>
          <PendingButton type="submit" variant="destructive" className="rounded-full" pendingLabel="Removing…">
            Remove
          </PendingButton>
        </form>
      ) : null}
      {more === "words" ? <AmendInWords entry={entry} onDone={() => setMore(null)} /> : null}
      {more === "again" && today ? (
        <div className="bg-muted/50 rounded-2xl p-3">
          <LogAgainForm entry={entry} mealTypes={mealTypes} defaultDate={today} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * "Actually that was 250g."
 *
 * Shows what the assistant read and what it would do, and applies nothing
 * until the user says so. An unclear reading offers no button at all — the
 * amount above it is the answer in that case, and pretending to understand
 * would be worse than admitting the sentence was ambiguous.
 */
function AmendInWords({
  entry,
  onDone,
}: {
  entry: DiaryEntry;
  onDone: () => void;
}) {
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<{
    intent:
      | { kind: "amount"; amount: number; unit: "g" | "ml" | "serving" }
      | { kind: "remove" }
      | { kind: "unclear" };
    preview?: { grams: number; kcal: number } | null;
  } | null>(null);

  const [state, formAction] = useActionState<AiLogState, FormData>(
    applyCorrection,
    {},
  );

  const [handledOk, setHandledOk] = useState(false);
  if (Boolean(state.ok) !== handledOk) {
    setHandledOk(Boolean(state.ok));
    if (state.ok) onDone();
  }

  async function read(event: React.FormEvent) {
    event.preventDefault();
    if (text.trim().length === 0) return;

    setReading(true);
    setError(null);
    setProposal(null);
    try {
      const response = await fetch("/api/ai/correct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId: entry.id, text }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error ?? "The assistant could not be reached.");
        return;
      }
      setProposal(body);
    } catch {
      setError("Could not reach the assistant.");
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="bg-muted/50 space-y-2 rounded-2xl p-3">
      <form onSubmit={read} className="flex items-center gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="actually that was 250g"
          aria-label={`Describe the change to ${entry.foodName}`}
        />
        <PendingButton
          type="submit"
          variant="secondary"
          pending={reading}
          pendingLabel="Reading…"
          disabled={text.trim().length === 0}
        >
          Read
        </PendingButton>
      </form>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      {state.error ? <p className="text-destructive text-sm">{state.error}</p> : null}

      {proposal?.intent.kind === "amount" ? (
        <form action={formAction} className="flex items-center gap-2">
          <input type="hidden" name="entryId" value={entry.id} />
          <input type="hidden" name="amount" value={proposal.intent.amount} />
          <input type="hidden" name="unit" value={proposal.intent.unit} />
          <p className="min-w-0 flex-1 text-sm">
            Change to {proposal.intent.amount} {proposal.intent.unit}
            {proposal.preview
              ? ` — ${Math.round(proposal.preview.kcal)} kcal instead of ${Math.round(entry.kcal)}`
              : ""}
            .
          </p>
          <PendingButton type="submit" pendingLabel="Applying…">
            Apply
          </PendingButton>
        </form>
      ) : null}

      {proposal?.intent.kind === "remove" ? (
        <form action={deleteEntry} className="flex items-center gap-2">
          <input type="hidden" name="entryId" value={entry.id} />
          <p className="min-w-0 flex-1 text-sm">Remove this entry?</p>
          <PendingButton type="submit" variant="destructive">
            Remove
          </PendingButton>
        </form>
      ) : null}

      {proposal?.intent.kind === "unclear" ? (
        <p className="text-muted-foreground text-sm">
          That could not be read as a change to the amount. Set it with the amount above.
        </p>
      ) : null}
    </div>
  );
}
