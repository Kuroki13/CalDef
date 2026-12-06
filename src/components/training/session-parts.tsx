"use client";

/**
 * The pieces of the live workout screen (CalDef 2.0 phase 3), kept free of
 * its state so each says one thing: a set's state in a word and a shape, a
 * stepper whose figure is also a typed field, the rest arc, the sync pill.
 */

import { Check, CircleAlert, CloudOff, Minus, Pause, Play, Plus } from "lucide-react";

import { Spinner } from "@/components/pending-button";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/training/format";
import type { QueueState } from "@/lib/training/save-queue";
import { SET_STATE_LABEL, type SetState } from "@/lib/training/session-flow";
import { isPaused, restRemaining, type RestTimer } from "@/lib/training/timer";
import { cn } from "@/lib/utils";

/**
 * A set's disc. Saved is filled; Saving spins; Waiting to sync is outlined
 * and hatched in amber; Not saved carries the warning mark; Now is a heavy
 * ring; Planned a quiet one. No two states differ by colour alone.
 */
export function SetDisc({ state, number }: { state: SetState; number: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
        state === "saved" && "bg-volt text-volt-foreground",
        state === "saving" && "text-volt ring-volt ring-2 ring-inset",
        state === "waiting" &&
          "text-warning ring-warning bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--warning)_22%,transparent)_0_3px,transparent_3px_6px)] ring-2 ring-inset",
        state === "refused" && "text-destructive ring-destructive bg-destructive/10 ring-2 ring-inset",
        state === "now" && "text-volt ring-volt ring-[2.5px] ring-inset",
        state === "planned" && "text-muted-foreground ring-planned ring-[1.75px] ring-inset",
      )}
    >
      {state === "saved" ? (
        <Check className="size-4" strokeWidth={2.75} />
      ) : state === "saving" ? (
        <Spinner className="size-3.5" />
      ) : state === "waiting" ? (
        <CloudOff className="size-3.5" strokeWidth={2.25} />
      ) : state === "refused" ? (
        <CircleAlert className="size-4" strokeWidth={2.25} />
      ) : (
        number
      )}
    </span>
  );
}

export function SetStateWord({ state, className }: { state: SetState; className?: string }) {
  return (
    <span
      className={cn(
        "shrink-0 text-right text-xs",
        state === "saved" && "text-success",
        state === "saving" && "text-muted-foreground",
        state === "waiting" && "text-warning font-medium",
        state === "refused" && "text-destructive font-semibold",
        state === "now" && "text-volt font-semibold",
        state === "planned" && "text-muted-foreground",
        className,
      )}
    >
      {SET_STATE_LABEL[state]}
    </span>
  );
}

export type SetRow = {
  id: number;
  number: number;
  state: SetState;
  /** "80 kg × 6"; for a planned set, the suggestion. */
  text: string | null;
  selected: boolean;
};

/**
 * The exercise's sets, one row each. A row is a button: tapping a saved set
 * opens it for correction, tapping a planned one makes it the set to do.
 */
export function SetRows({
  rows,
  exerciseName,
  onSelect,
}: {
  rows: SetRow[];
  exerciseName: string;
  onSelect: (setId: number) => void;
}) {
  return (
    <ol className="divide-border/70 -mx-1 divide-y" aria-label={`Sets of ${exerciseName}`}>
      {rows.map((row) => (
        <li key={row.id}>
          <button
            type="button"
            aria-current={row.selected ? "step" : undefined}
            aria-label={`Set ${row.number}: ${row.text ?? "no figures yet"}, ${SET_STATE_LABEL[row.state]}${
              row.state === "saved" ? " — tap to correct it" : ""
            }`}
            onClick={() => onSelect(row.id)}
            className={cn(
              "flex min-h-12 w-full items-center gap-3 rounded-xl px-1 text-left transition-colors",
              row.selected && row.state !== "now" && "bg-muted",
            )}
          >
            <SetDisc state={row.state} number={row.number} />
            <span
              className={cn(
                "min-w-0 flex-1 truncate tabular-nums",
                row.state === "planned" && "text-muted-foreground",
                row.state === "now" && "text-volt font-semibold",
                (row.state === "saved" || row.state === "saving" || row.state === "waiting") && "font-medium",
              )}
            >
              {row.text ?? "—"}
            </span>
            <SetStateWord state={row.state} />
          </button>
        </li>
      ))}
    </ol>
  );
}

/**
 * A 56 × 68 stepper. The figure in the middle is a real field — tap it and
 * type (a comma is accepted) — and the buttons move it by the step. An empty
 * field shows the suggestion, pale, and steps from it.
 */
export function Stepper({
  id,
  label,
  caption,
  value,
  placeholder,
  inputMode,
  invalid,
  disabled,
  stepLabel,
  onChange,
  onStep,
}: {
  id: string;
  label: string;
  caption: string | null;
  value: string;
  placeholder: string;
  inputMode: "decimal" | "numeric" | "text";
  invalid: boolean;
  disabled: boolean;
  /** e.g. "2.5 kg" — read out on the buttons. */
  stepLabel: string;
  onChange: (value: string) => void;
  onStep: (direction: 1 | -1) => void;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-muted-foreground text-sm font-semibold">
        {label}
      </label>
      <div
        className={cn(
          "bg-muted grid h-[4.25rem] grid-cols-[2.75rem_1fr_2.75rem] items-stretch rounded-[1.125rem]",
          invalid && "ring-destructive ring-2",
        )}
      >
        <button
          type="button"
          disabled={disabled}
          aria-label={`${stepLabel} less`}
          onClick={() => onStep(-1)}
          className="text-muted-foreground active:bg-volt-soft flex items-center justify-center rounded-[1.125rem] disabled:opacity-40"
        >
          <Minus className="size-[1.375rem]" aria-hidden />
        </button>
        <input
          id={id}
          value={value}
          placeholder={placeholder}
          inputMode={inputMode}
          enterKeyHint="done"
          autoComplete="off"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className={cn(
            "figure focus:bg-card focus:ring-volt placeholder:text-muted-foreground/55 w-full min-w-0 rounded-xl bg-transparent text-center font-light outline-none focus:ring-2 focus:ring-inset",
            // The figure shrinks rather than being cut: "102.5" has to fit
            // a 360-pixel phone's half-width stepper.
            (value || placeholder).length <= 3
              ? "text-[2rem]"
              : (value || placeholder).length === 4
                ? "text-[1.625rem]"
                : "text-[1.375rem]",
          )}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={`${stepLabel} more`}
          onClick={() => onStep(1)}
          className="text-muted-foreground active:bg-volt-soft flex items-center justify-center rounded-[1.125rem] disabled:opacity-40"
        >
          <Plus className="size-[1.375rem]" aria-hidden />
        </button>
      </div>
      {caption ? <p className="text-muted-foreground text-center text-xs">{caption}</p> : null}
    </div>
  );
}

/** The honest state of saving, in the session header. */
export function SyncPill({ state, onRetry }: { state: QueueState; onRetry: () => void }) {
  const base = "inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold";
  if (state.refused !== null) {
    return (
      <span className={cn(base, "bg-destructive/10 text-destructive")}>
        <CircleAlert className="size-3.5" aria-hidden /> A set was not saved
      </span>
    );
  }
  if (state.status === "unsaved") {
    return (
      <button type="button" onClick={onRetry} className={cn(base, "bg-warning/15 text-warning")}>
        <CloudOff className="size-3.5" aria-hidden />
        {state.pending} not sent yet · Retry
      </button>
    );
  }
  if (state.status === "saving") {
    return (
      <span className={cn(base, "bg-muted text-muted-foreground")} role="status">
        <Spinner className="size-3.5" /> Saving…
      </span>
    );
  }
  return (
    <span className={cn(base, "bg-success/10 text-success")} role="status">
      <Check className="size-3.5" aria-hidden /> All sets saved
    </span>
  );
}

/** One thin segment per set, in order: the whole workout at a glance. */
export function ProgressSegments({ states }: { states: SetState[] }) {
  if (states.length === 0) return null;
  return (
    <div aria-hidden className="flex gap-[3px]">
      {states.map((state, i) => (
        <i
          key={i}
          className={cn(
            "h-[5px] min-w-0 flex-1 rounded-full",
            state === "saved" && "bg-volt",
            state === "saving" && "bg-volt/50",
            state === "waiting" &&
              "ring-warning bg-[repeating-linear-gradient(135deg,var(--warning)_0_3px,transparent_3px_6px)] ring-1 ring-inset",
            state === "refused" && "bg-destructive",
            state === "now" && "bg-muted ring-volt ring-[1.5px] ring-inset",
            state === "planned" && "bg-muted",
          )}
        />
      ))}
    </div>
  );
}

const RING_R = 104;
const RING_C = 2 * Math.PI * RING_R;

/**
 * The rest: one smooth arc that empties as the rest runs out, the time left
 * inside it. Drawn from the end time, so it is right after the phone wakes.
 */
export function RestRing({
  timer,
  now,
  onAdjust,
  onPauseToggle,
}: {
  timer: RestTimer;
  now: number;
  onAdjust: (deltaSeconds: number) => void;
  onPauseToggle: () => void;
}) {
  const left = restRemaining(timer, now);
  const paused = isPaused(timer);
  const fraction = Math.min(1, Math.max(0, left / timer.totalSeconds));

  return (
    <div className="grid justify-items-center gap-4">
      <p className="eyebrow">{paused ? "Rest · paused" : "Rest"}</p>
      <div role="timer" aria-label={`Rest: ${formatClock(left)} left`} className="relative size-[15.5rem]">
        <svg viewBox="0 0 250 250" className="size-full" aria-hidden>
          <circle cx="125" cy="125" r={RING_R} fill="none" className="stroke-muted" strokeWidth="7" />
          <circle
            cx="125"
            cy="125"
            r={RING_R}
            fill="none"
            className="stroke-volt transition-[stroke-dashoffset] duration-500 ease-linear motion-reduce:transition-none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={RING_C.toFixed(1)}
            strokeDashoffset={(RING_C * (1 - fraction)).toFixed(1)}
            transform="rotate(-90 125 125)"
            style={{ filter: "drop-shadow(0 0 6px color-mix(in oklch, var(--volt) 45%, transparent))" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="figure text-[3.75rem] leading-none font-extralight">{formatClock(left)}</span>
          <span className="text-muted-foreground mt-2 font-mono text-xs tracking-[0.12em] uppercase">
            of {formatClock(timer.totalSeconds)}
          </span>
        </div>
      </div>
      <div className="grid w-full grid-cols-3 gap-2">
        <Button type="button" variant="secondary" size="lg" className="rounded-2xl" onClick={() => onAdjust(-15)}>
          −15 s
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="rounded-2xl"
          onClick={onPauseToggle}
          aria-label={paused ? "Resume rest" : "Pause rest"}
        >
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          {paused ? "Resume" : "Pause"}
        </Button>
        <Button type="button" variant="secondary" size="lg" className="rounded-2xl" onClick={() => onAdjust(15)}>
          +15 s
        </Button>
      </div>
    </div>
  );
}

/**
 * The bottom of the live screen: its one primary action, always under the
 * thumb. A solid bar, not a layer — the page leaves room for it.
 */
export function SessionDock({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-card dark:bg-background pb-safe fixed inset-x-0 bottom-0 z-30 border-t lg:left-60">
      <div className="mx-auto grid max-w-xl gap-2 px-4 pt-3 pb-3">{children}</div>
    </div>
  );
}
