"use client";

/**
 * The session in progress — the screen used at the gym, one-handed.
 *
 * CalDef 2.0 (DESIGN_DIRECTION §0): full screen, no tab bar, one exercise
 * at a time, and ONE primary action at the bottom whose words say what it
 * does — "Complete set 2 · 80 kg × 6", or "Skip rest" while resting. The
 * screen moves through explicit states (`lib/training/session-flow.ts`):
 * set ready → saving → resting → next set ready, or refused. A set can
 * never be completed during a rest: there is no Complete button then.
 *
 * What it promises, and how:
 *
 * - Nothing typed is lost. Every change to a set goes into a save queue
 *   (`lib/training/save-queue.ts`) that sends it, keeps it if the network
 *   fails, and mirrors what is waiting to this device's storage — so a
 *   refresh, or the tab being closed while offline, sends it next time.
 * - Each set says its real state, in a word and a shape: Saved only when
 *   the server has it, Waiting to sync while it is only on this phone, Not
 *   saved when the server refused it — and then nothing moves on until it
 *   is edited and retried, or undone.
 * - The session is only called finished once the database has confirmed
 *   it, and that is only asked after every pending save has landed.
 * - Times are clock subtraction (`lib/training/timer.ts`), right again the
 *   moment the phone wakes.
 *
 * Adding, replacing or removing an exercise here changes this session and
 * never the template it came from.
 */

import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CloudOff,
  EllipsisVertical,
  Flag,
  Info,
  Minus,
  NotebookPen,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  addSessionExercisesAction,
  addSetAction,
  discardWorkoutAction,
  finishWorkoutAction,
  removeSessionExerciseAction,
  removeSetAction,
  replaceSessionExerciseAction,
  saveSetAction,
  updateSessionExerciseAction,
  updateSessionNotesAction,
} from "@/app/(app)/training/actions";
import { PendingButton, Spinner } from "@/components/pending-button";
import { AlternativesSheet } from "@/components/training/alternatives-sheet";
import { ExercisePickerSheet } from "@/components/training/exercise-picker";
import {
  ProgressSegments,
  RestRing,
  SessionDock,
  SetDisc,
  SetRows,
  SetStateWord,
  Stepper,
  SyncPill,
  type SetRow,
} from "@/components/training/session-parts";
import {
  fromDraft,
  stepField,
  stepSize,
  toDraft,
  valuesToText,
  type DraftField,
  type SetDraft,
} from "@/components/training/set-draft";
import { useIsClient, useNow } from "@/components/training/use-now";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  describeRepTarget,
  describeSet,
  distanceUnit,
  formatClock,
  formatWeight,
  weightUnit,
} from "@/lib/training/format";
import type { SetInput } from "@/lib/training/input";
import {
  isCompletable,
  loadConvention,
  type ExerciseSessionRecord,
} from "@/lib/training/metrics";
import {
  SaveQueue,
  type QueueState,
  type QueueStorage,
} from "@/lib/training/save-queue";
import {
  sessionPhase,
  setIdOf,
  setKey,
  setState,
  type SetState,
} from "@/lib/training/session-flow";
import {
  adjustRest,
  elapsedSeconds,
  isPaused,
  parseRestTimer,
  pauseRest,
  resumeRest,
  startRest,
  type RestTimer,
} from "@/lib/training/timer";
import type {
  Exercise,
  Measure,
  SessionExercise,
  SetValues,
  WorkoutSession,
} from "@/lib/training/types";
import type { UnitSystem } from "@/lib/units";
import { cn } from "@/lib/utils";

type DraftExercise = Omit<SessionExercise, "sets"> & { sets: SetDraft[] };

/**
 * Everything this screen keeps on the device lives under one prefix that
 * names the ACCOUNT and the session: `caldef.<user>.session.<id>.…`. Two
 * people sharing a phone therefore never see each other's unsent sets, and
 * anything not belonging to the session on screen is removed on arrival.
 * Signing out clears the lot (`clearTrainingStorage`).
 */
const STORAGE_ROOT = "caldef.";
const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
/** How long "Rest over" stays said after the timer ran out. */
const REST_OVER_NOTE_MS = 6000;

function browserStorage(key: string): QueueStorage | null {
  try {
    const store = window.localStorage;
    return {
      read: () => store.getItem(key),
      write: (value) => (value === null ? store.removeItem(key) : store.setItem(key, value)),
    };
  } catch {
    return null;
  }
}

/** Leftovers of sessions that are no longer the one in progress. */
function forgetOtherSessions(keep: string) {
  try {
    const stale: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(STORAGE_ROOT) && key.includes(".session.") && !key.startsWith(keep)) {
        stale.push(key);
      }
    }
    for (const key of stale) window.localStorage.removeItem(key);
  } catch {
    // Storage unavailable: nothing to tidy.
  }
}

type Props = {
  session: WorkoutSession;
  previous: Record<number, ExerciseSessionRecord>;
  exercises: Exercise[];
  units: UnitSystem;
  /** True when "Start" opened a session that was already running. */
  resumed: boolean;
  /** Whose device storage this is; see STORAGE_ROOT. */
  userId: string;
};

/** Removes every unsent set and timer kept on this device. For sign-out. */
export function clearTrainingStorage() {
  try {
    const stale: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(STORAGE_ROOT) && key.includes(".session.")) stale.push(key);
    }
    for (const key of stale) window.localStorage.removeItem(key);
  } catch {
    // Nothing stored, or storage unavailable.
  }
}

/**
 * Rendered in the browser only: its first state is read from this device's
 * storage (unsent saves, a running rest timer), which the server cannot
 * know and must not guess at.
 */
export function ActiveSession(props: Props) {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="text-muted-foreground flex items-center gap-2 py-10 text-sm">
        <Spinner className="size-4" /> Opening your session…
      </div>
    );
  }
  return <ActiveSessionLive {...props} />;
}

function ActiveSessionLive({ session, previous: initialPrevious, exercises: catalogue, units, resumed, userId }: Props) {
  // Grows as exercises are added or swapped in: each arrives with last
  // time's sets, so "Reuse" works without a reload.
  const [previous, setPrevious] = useState(initialPrevious);
  const router = useRouter();
  const now = useNow(500);
  const storagePrefix = `${STORAGE_ROOT}${userId}.session.${session.id}.`;
  const queueKey = `${storagePrefix}queue`;
  const restKey = `${storagePrefix}rest`;

  const [saveState, setSaveState] = useState<QueueState>({
    status: "saved", pending: 0, error: null, waiting: [], refused: null,
  });
  // The set completed last, while its first send is out: the screen shows
  // "Saving set N…" and locks Complete until the queue has an answer.
  const [justCompleted, setJustCompleted] = useState<string | null>(null);
  const [queue] = useState(
    () =>
      new SaveQueue<SetInput>(
        async (_key, value) => saveSetAction(value),
        browserStorage(queueKey),
        (state) => {
          setSaveState(state);
          setJustCompleted((key) =>
            key !== null && state.status === "saving" && state.waiting.includes(key) ? key : null,
          );
        },
      ),
  );

  const [items, setItems] = useState<DraftExercise[]>(() => {
    // Saves a previous visit could not send are newer than what the server
    // returned: show them, so the screen matches what was typed.
    const unsent = new Map<number, SetInput>();
    try {
      const raw = window.localStorage.getItem(queueKey);
      for (const entry of raw ? (JSON.parse(raw) as [string, SetInput][]) : []) {
        if (entry?.[1]?.setId) unsent.set(entry[1].setId, entry[1]);
      }
    } catch {
      // Unreadable: the server's copy stands.
    }
    return session.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => {
        const pending = unsent.get(set.id);
        return toDraft(
          pending
            ? { ...set, weightKg: pending.weightKg, reps: pending.reps, durationS: pending.durationS, distanceM: pending.distanceM, completedAt: pending.completedAt }
            : set,
          units,
        );
      }),
    }));
  });
  const [catalogueList, setCatalogueList] = useState(catalogue);
  const [rest, setRestState] = useState<RestTimer | null>(() => {
    try {
      return parseRestTimer(window.localStorage.getItem(restKey));
    } catch {
      return null;
    }
  });
  const [notes, setNotes] = useState(session.notes ?? "");
  const [picker, setPicker] = useState<{ replaceId: number | null } | null>(null);
  // The session exercise an alternative is being looked for.
  const [alternativeFor, setAlternativeFor] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [openNotes, setOpenNotes] = useState<number[]>([]);
  const [finishing, setFinishing] = useState(false);
  const buzzedFor = useRef<number | null>(null);
  // The exercise on screen when it is not the one in progress (chosen from
  // the list), and a set opened by hand — a saved one to correct, or a
  // planned one to do out of order. Null follows the workout.
  const [focusId, setFocusId] = useState<number | null>(null);
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);
  // While a field has the keyboard, the dock steps aside so the field and
  // the keyboard have the screen.
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    forgetOtherSessions(storagePrefix);
    queue.resume();
    const retry = () => queue.retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [queue, storagePrefix]);

  // A short buzz when the rest ends — only while the app is open, which is
  // the only time a web page is allowed to. (iOS does not vibrate at all.)
  useEffect(() => {
    if (!rest || isPaused(rest) || now < rest.endsAt || buzzedFor.current === rest.endsAt) return;
    buzzedFor.current = rest.endsAt;
    if (now - rest.endsAt < 2000) navigator.vibrate?.(200);
  }, [rest, now]);

  function setRest(next: RestTimer | null) {
    setRestState(next);
    try {
      if (next) window.localStorage.setItem(restKey, JSON.stringify(next));
      else window.localStorage.removeItem(restKey);
    } catch {
      // The timer still runs in memory.
    }
  }

  /**
   * What a blank set would most plausibly be: last time's, else the set
   * above, else the plan (target weight, the bottom of the rep range).
   */
  function suggestion(exercise: DraftExercise, index: number): SetValues | null {
    const last = previous[exercise.exerciseId];
    if (last && last.sets.length > 0) {
      return last.sets[Math.min(index, last.sets.length - 1)];
    }
    for (let i = index - 1; i >= 0; i--) {
      const above = fromDraft(exercise.sets[i], exercise.measure, units);
      if (above && isCompletable(exercise.measure, above)) return above;
    }
    const plan: SetValues = {
      weightKg: exercise.measure === "weight_reps" ? exercise.targetWeightKg : null,
      reps: exercise.measure === "weight_reps" || exercise.measure === "reps" ? (exercise.repMin ?? exercise.repMax) : null,
      durationS: null,
      distanceM: null,
    };
    return isCompletable(exercise.measure, plan) ? plan : null;
  }

  function applySet(exerciseId: number, draft: SetDraft, measure: Measure) {
    setItems((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, sets: exercise.sets.map((s) => (s.id === draft.id ? draft : s)) }
          : exercise,
      ),
    );
    const values = fromDraft(draft, measure, units);
    // A field that does not parse is shown as invalid and not sent; the
    // last good value stays on the server until it is fixed.
    if (!values) return;
    queue.push(setKey(draft.id), { setId: draft.id, ...values, completedAt: draft.completedAt });
  }

  /** Changes this screen only — for a save the server refused. */
  function replaceLocally(exerciseId: number, draft: SetDraft) {
    setItems((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, sets: exercise.sets.map((s) => (s.id === draft.id ? draft : s)) }
          : exercise,
      ),
    );
  }

  /**
   * What completing this set would record: the figures typed, and for any
   * left empty, the suggestion ("same as suggested" — one tap, no typing).
   * The Complete button shows exactly this, so what it says is what is saved.
   */
  function whatCompleteRecords(
    exercise: DraftExercise,
    index: number,
  ): { filled: SetDraft; values: SetValues | null; invalid: boolean; suggested: boolean } {
    const draft = exercise.sets[index];
    const typed = fromDraft(draft, exercise.measure, units);
    if (!typed) return { filled: draft, values: null, invalid: true, suggested: false };
    if (isCompletable(exercise.measure, typed)) {
      return { filled: draft, values: typed, invalid: false, suggested: false };
    }
    const guess = suggestion(exercise, index);
    if (!guess) return { filled: draft, values: null, invalid: false, suggested: false };
    const text = valuesToText(guess, units);
    const filled = {
      ...draft,
      weight: draft.weight || text.weight,
      reps: draft.reps || text.reps,
      duration: draft.duration || text.duration,
      distance: draft.distance || text.distance,
    };
    const values = fromDraft(filled, exercise.measure, units);
    return {
      filled,
      values: values && isCompletable(exercise.measure, values) ? values : null,
      invalid: false,
      suggested: true,
    };
  }

  function completeSet(exercise: DraftExercise, index: number) {
    setError(null);
    const draft = exercise.sets[index];
    if (draft.completedAt) return;

    const { filled, values, invalid } = whatCompleteRecords(exercise, index);
    if (invalid) {
      setError(`${exercise.name}, set ${index + 1}: check the figures first.`);
      return;
    }
    if (!values) {
      setError(`${exercise.name}, set ${index + 1}: enter what you did first.`);
      return;
    }

    const at = Date.now();
    // Named before the push: the queue reports synchronously, and the
    // report has to find this set already marked as the one being sent.
    setJustCompleted(setKey(draft.id));
    applySet(exercise.id, { ...filled, completedAt: new Date(at).toISOString() }, exercise.measure);
    setSelectedSetId(null);
    const openElsewhere = items.some((e) => e.sets.some((s) => !s.completedAt && s.id !== draft.id));
    const openHere = exercise.sets.some((s) => !s.completedAt && s.id !== draft.id);
    if (!openHere) setFocusId(null);
    // No rest after the last set: there is nothing to rest for.
    setRest(openElsewhere ? startRest(exercise.restSeconds, at, exercise.id) : null);
  }

  function uncompleteSet(exercise: DraftExercise, setId: number) {
    const draft = exercise.sets.find((s) => s.id === setId);
    if (!draft?.completedAt) return;
    applySet(exercise.id, { ...draft, completedAt: null }, exercise.measure);
    setSelectedSetId(setId);
  }

  async function run<T>(key: string, work: () => Promise<T>): Promise<T | null> {
    setBusy(key);
    setError(null);
    try {
      return await work();
    } catch {
      setError("No connection — that change was not made. Your sets are kept on this phone.");
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function addSet(exercise: DraftExercise) {
    const lastSet = exercise.sets.at(-1);
    const position = (lastSet?.position ?? -1) + 1;
    const carry = lastSet ? fromDraft(lastSet, exercise.measure, units) : null;
    const result = await run(`add-set:${exercise.id}`, () =>
      addSetAction({
        sessionExerciseId: exercise.id,
        position,
        // The next set usually repeats the load of the last one.
        weightKg: carry?.weightKg ?? null,
        durationS: null,
      }),
    );
    if (!result) return;
    if (!result.ok) return setError(result.error);
    setItems((current) =>
      current.map((e) =>
        e.id === exercise.id && !e.sets.some((s) => s.id === result.set.id)
          ? { ...e, sets: [...e.sets, toDraft(result.set, units)] }
          : e,
      ),
    );
    setFocusId(exercise.id);
    setSelectedSetId(null);
  }

  async function removeLastSet(exercise: DraftExercise) {
    const last = exercise.sets.at(-1);
    if (!last) return;
    queue.discard([setKey(last.id)]);
    const result = await run(`remove-set:${exercise.id}`, () => removeSetAction(last.id));
    if (!result) return;
    if (!result.ok) return setError(result.error);
    setItems((current) =>
      current.map((e) =>
        e.id === exercise.id ? { ...e, sets: e.sets.filter((s) => s.id !== last.id) } : e,
      ),
    );
    if (selectedSetId === last.id) setSelectedSetId(null);
  }

  async function removeExercise(exercise: DraftExercise) {
    queue.discard(exercise.sets.map((s) => setKey(s.id)));
    const result = await run(`remove:${exercise.id}`, () => removeSessionExerciseAction(exercise.id));
    if (!result) return;
    if (!result.ok) return setError(result.error);
    setItems((current) => current.filter((e) => e.id !== exercise.id));
    if (focusId === exercise.id) setFocusId(null);
    setSelectedSetId(null);
  }

  async function picked(chosen: Exercise[], given?: { replaceId: number | null }) {
    const target = given ?? picker;
    if (!target || chosen.length === 0) return;
    if (target.replaceId !== null) {
      const replaceId = target.replaceId;
      const result = await run("picker", () =>
        replaceSessionExerciseAction({ sessionExerciseId: replaceId, exerciseId: chosen[0].id }),
      );
      if (!result) return;
      if (!result.ok) {
        setPicker(null);
        return setError(result.error);
      }
      queue.discard(result.exercise.sets.map((s) => setKey(s.id)));
      setPrevious((current) => ({ ...current, ...result.previous }));
      setItems((current) =>
        current.map((e) =>
          e.id === replaceId
            ? { ...result.exercise, sets: result.exercise.sets.map((s) => toDraft(s, units)) }
            : e,
        ),
      );
      setSelectedSetId(null);
    } else {
      const result = await run("picker", () =>
        addSessionExercisesAction({ sessionId: session.id, exerciseIds: chosen.map((e) => e.id) }),
      );
      if (!result) return;
      if (!result.ok) {
        setPicker(null);
        return setError(result.error);
      }
      setPrevious((current) => ({ ...current, ...result.previous }));
      setItems((current) => [
        ...current,
        ...result.exercises
          .filter((added) => !current.some((e) => e.id === added.id))
          .map((e) => ({ ...e, sets: e.sets.map((s) => toDraft(s, units)) })),
      ]);
    }
    setPicker(null);
    setAlternativeFor(null);
  }

  async function saveExerciseDetails(
    exercise: DraftExercise,
    change: { notes?: string | null; restSeconds?: number },
  ) {
    setItems((current) =>
      current.map((e) =>
        e.id === exercise.id
          ? { ...e, notes: change.notes !== undefined ? change.notes : e.notes, restSeconds: change.restSeconds ?? e.restSeconds }
          : e,
      ),
    );
    const result = await run(`details:${exercise.id}`, () =>
      updateSessionExerciseAction({ sessionExerciseId: exercise.id, ...change }),
    );
    if (result && !result.ok) setError(result.error);
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    try {
      // Every set has to be on the server before the session is closed over it.
      const flushed = await queue.flush();
      if (!flushed) {
        setError("Some sets are not saved yet. Check your connection, then finish again — nothing is lost.");
        return;
      }
      if ((session.notes ?? "") !== notes.trim()) {
        const noted = await updateSessionNotesAction(session.id, notes);
        if (!noted.ok) return setError(noted.error);
      }
      const result = await finishWorkoutAction(session.id);
      if (!result.ok) return setError(result.error);
      setRest(null);
      router.push(`/training/history/${session.id}?done=1`);
      router.refresh();
    } catch {
      setError("No connection. The session is not finished yet — your sets are kept, try again.");
    } finally {
      setFinishing(false);
      setConfirmFinish(false);
    }
  }

  async function discard() {
    const result = await run("discard", () => discardWorkoutAction(session.id));
    if (!result) return;
    if (!result.ok) return setError(result.error);
    queue.discard(items.flatMap((e) => e.sets.map((s) => setKey(s.id))));
    setRest(null);
    router.push("/training");
    router.refresh();
  }

  /** Back to where the workout was opened from; it keeps running. */
  function leave() {
    if (window.history.length > 1) router.back();
    else router.push("/training");
  }

  // ---- Where the workout is ----------------------------------------------

  // The exercise in progress: the first with a set still to do.
  const currentIndex = items.findIndex((e) => e.sets.some((set) => !set.completedAt));
  const current = currentIndex >= 0 ? items[currentIndex] : null;
  const focused = items.find((e) => e.id === focusId) ?? current ?? items.at(-1) ?? null;
  const focusIndex = focused ? items.indexOf(focused) : -1;

  const selectedIndex = focused ? focused.sets.findIndex((s) => s.id === selectedSetId) : -1;
  const openIndex = focused ? focused.sets.findIndex((s) => !s.completedAt) : -1;
  // The set the editor holds: one opened by hand, else the focused
  // exercise's next open set.
  const targetIndex = selectedIndex >= 0 ? selectedIndex : openIndex;
  const target = focused && targetIndex >= 0 ? focused.sets[targetIndex] : null;
  const correcting = target?.completedAt != null;
  const record = focused && target && !correcting ? whatCompleteRecords(focused, targetIndex) : null;

  // A refusal names a set; find it, if it is still on screen.
  const refusedId = setIdOf(saveState.refused);
  const refusedAt = (() => {
    for (const exercise of items) {
      const index = exercise.sets.findIndex((s) => s.id === refusedId);
      if (index >= 0) return { exercise, index };
    }
    return null;
  })();

  const phase = sessionPhase({
    justCompleted,
    refusedSetKnown: refusedAt !== null,
    queue: saveState,
    rest,
    now,
    hasOpenSet: current !== null,
  });

  const stateOf = (exercise: DraftExercise, set: SetDraft): SetState =>
    setState({
      setId: set.id,
      completed: set.completedAt !== null,
      isNow: phase === "ready" && exercise === focused && set === target && !correcting,
      queue: saveState,
    });

  const allStates = items.flatMap((e) => e.sets.map((s) => stateOf(e, s)));
  const doneSets = items.reduce((n, e) => n + e.sets.filter((s) => s.completedAt).length, 0);
  const totalSets = items.reduce((n, e) => n + e.sets.length, 0);
  const openSets = totalSets - doneSets;

  const restOver =
    rest !== null && !isPaused(rest) && now >= rest.endsAt && now < rest.endsAt + REST_OVER_NOTE_MS;

  // When the exercise on screen changes by itself, the page starts at it.
  const shownFocus = useRef(focused?.id ?? null);
  useEffect(() => {
    const id = focused?.id ?? null;
    if (id === null || shownFocus.current === id) return;
    shownFocus.current = id;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [focused?.id]);

  function rowsFor(exercise: DraftExercise): SetRow[] {
    return exercise.sets.map((set, index) => {
      const state = stateOf(exercise, set);
      let text: string | null;
      if (set.completedAt || state === "refused") {
        const values = fromDraft(set, exercise.measure, units);
        text = values ? describeSet(exercise.measure, values, units) : null;
      } else {
        const planned = whatCompleteRecords(exercise, index).values;
        text = planned ? describeSet(exercise.measure, planned, units) : null;
      }
      return {
        id: set.id,
        number: index + 1,
        state,
        text,
        selected: exercise === focused && set === target,
      };
    });
  }

  // ---- The screen --------------------------------------------------------

  const header = (
    <header className="bg-card dark:bg-background pt-safe sticky top-0 z-20 -mx-4 border-b px-4 lg:mx-0 lg:rounded-b-2xl">
      <div className="flex h-14 items-center gap-2">
        <button
          type="button"
          onClick={leave}
          className="text-volt -ml-2 flex min-h-11 items-center gap-0.5 pr-2 text-base font-medium"
          aria-label="Back — the workout keeps running"
        >
          <ChevronLeft className="size-6" aria-hidden />
          Back
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-[1.0625rem] font-semibold">{session.name}</h1>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Workout menu"
            className="bg-muted -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full"
          >
            <EllipsisVertical className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuItem onSelect={() => setPicker({ replaceId: null })}>
              <Plus aria-hidden /> Add exercise
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setNotesOpen(true)}>
              <NotebookPen aria-hidden /> Session notes
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setConfirmFinish(true)}>
              <Flag aria-hidden /> Finish workout
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDiscard(true)}>
              <Trash2 aria-hidden /> Discard workout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 pb-2.5 text-[0.8125rem]">
        <span className="tabular-nums" role="timer" aria-label="Workout time">
          Session {formatClock(elapsedSeconds(session.startedAt, now))}
        </span>
        <span aria-hidden>·</span>
        <span className="tabular-nums">
          {doneSets} of {totalSets} sets
        </span>
        <span className="flex-1" />
        <SyncPill state={saveState} onRetry={() => queue.retry()} />
      </div>
      <div className="pb-3">
        <ProgressSegments states={allStates} />
      </div>
    </header>
  );

  let body: React.ReactNode;
  let dock: React.ReactNode;

  if (phase === "resting" && rest) {
    const after = items.find((e) => e.id === rest.sessionExerciseId) ?? null;
    const lastDone = after
      ? [...after.sets].filter((s) => s.completedAt).sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1))[0]
      : undefined;
    const nextExercise = current;
    const nextIndex = nextExercise ? nextExercise.sets.findIndex((s) => !s.completedAt) : -1;
    const nextValues = nextExercise && nextIndex >= 0 ? whatCompleteRecords(nextExercise, nextIndex).values : null;

    body = (
      <div className="space-y-3 pt-5">
        <RestRing
          timer={rest}
          now={now}
          onAdjust={(delta) => setRest(adjustRest(rest, delta, Date.now()))}
          onPauseToggle={() =>
            setRest(isPaused(rest) ? resumeRest(rest, Date.now()) : pauseRest(rest, Date.now()))
          }
        />
        {after && lastDone ? (
          (() => {
            const state = stateOf(after, lastDone);
            const values = fromDraft(lastDone, after.measure, units);
            return (
              <div className="bg-card flex items-center gap-3 rounded-2xl px-4 py-3">
                <SetDisc state={state} number={after.sets.indexOf(lastDone) + 1} />
                <p className="min-w-0 flex-1">
                  <span className="text-muted-foreground block text-[0.8125rem] leading-snug">
                    Just logged · {after.name}, set {after.sets.indexOf(lastDone) + 1}
                  </span>
                  <span className="block font-semibold tabular-nums">
                    {values ? describeSet(after.measure, values, units) : "—"}
                  </span>
                </p>
                <SetStateWord state={state} />
              </div>
            );
          })()
        ) : null}
        {nextExercise && nextIndex >= 0 ? (
          <div className="bg-card flex items-center gap-3 rounded-2xl px-4 py-3">
            <p className="min-w-0 flex-1">
              <span className="eyebrow block">Next</span>
              <span className="block leading-snug font-semibold">
                {nextExercise.name} · set {nextIndex + 1} of {nextExercise.sets.length}
              </span>
            </p>
            <span className="figure shrink-0 text-lg">
              {nextValues ? describeSet(nextExercise.measure, nextValues, units) : "—"}
            </span>
          </div>
        ) : null}
      </div>
    );
    dock = (
      <Button
        type="button"
        variant="volt"
        className="h-[3.625rem] w-full rounded-2xl text-base"
        onClick={() => setRest(null)}
      >
        Skip rest <ChevronRight aria-hidden />
      </Button>
    );
  } else {
    const exerciseCard = focused ? (
      <ExerciseCard
        exercise={focused}
        index={focusIndex}
        count={items.length}
        units={units}
        last={previous[focused.exerciseId] ?? null}
        setNumber={targetIndex + 1}
        rows={rowsFor(focused)}
        onSelect={(setId) => {
          setSelectedSetId(setId === target?.id && selectedSetId !== null ? null : setId);
        }}
        onAlternative={() => setAlternativeFor(focused.id)}
        onReplace={() => setPicker({ replaceId: focused.id })}
        onNote={() => setOpenNotes((ids) => [...ids, focused.id])}
        onRemoveLastSet={() => void removeLastSet(focused)}
        onRemove={() => void removeExercise(focused)}
        noteOpen={openNotes.includes(focused.id) || Boolean(focused.notes)}
        onNoteSave={(value) => {
          if (value !== (focused.notes ?? null)) void saveExerciseDetails(focused, { notes: value });
        }}
      >
        {target && phase !== "refused" ? (
          <SetEditor
            key={target.id}
            exercise={focused}
            draft={target}
            index={targetIndex}
            units={units}
            correcting={correcting}
            locked={phase === "saving"}
            suggested={(() => {
              const guess = suggestion(focused, targetIndex);
              return guess ? valuesToText(guess, units) : null;
            })()}
            last={previous[focused.exerciseId]?.sets[targetIndex] ?? null}
            lastDate={previous[focused.exerciseId]?.date ?? null}
            onChange={(draft) => applySet(focused.id, draft, focused.measure)}
            onUndo={() => uncompleteSet(focused, target.id)}
          />
        ) : null}
        <div className="flex items-center gap-2 pt-1">
          <PendingButton
            type="button"
            variant="secondary"
            className="rounded-full px-4"
            pending={busy === `add-set:${focused.id}` || busy === `remove-set:${focused.id}`}
            disabled={focused.sets.length >= 50}
            onClick={() => void addSet(focused)}
          >
            <Plus aria-hidden /> Add set
          </PendingButton>
          <label className="text-muted-foreground ml-auto flex items-center gap-2 text-sm font-medium">
            Rest
            <select
              className="border-input bg-card text-foreground h-11 rounded-full border px-3 text-base font-medium md:text-sm"
              value={focused.restSeconds}
              onChange={(event) =>
                void saveExerciseDetails(focused, { restSeconds: Number(event.target.value) })
              }
            >
              {[...new Set([...REST_OPTIONS, focused.restSeconds])]
                .sort((a, b) => a - b)
                .map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds === 0 ? "Off" : formatClock(seconds)}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </ExerciseCard>
    ) : null;

    const others = items.filter((e) => e !== focused);

    body = (
      <div className="space-y-3 pt-4">
        {resumed ? (
          <Alert>
            <AlertDescription>
              You already had this workout in progress, so it was opened instead
              of starting a new one. Finish or discard it first.
            </AlertDescription>
          </Alert>
        ) : null}

        {phase === "refused" && refusedAt ? (
          <div role="alert" className="bg-destructive/10 flex gap-3 rounded-2xl px-4 py-3">
            <CircleAlert className="text-destructive mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1 text-sm">
              <p>
                <b className="font-semibold">
                  {refusedAt.exercise.name}, set {refusedAt.index + 1} was not saved.
                </b>{" "}
                {saveState.error?.replace(/([^.!?])$/, "$1.")} It was not retried, and nothing moved on.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="rounded-full"
                  onClick={() => {
                    const { exercise, index } = refusedAt;
                    replaceLocally(exercise.id, { ...exercise.sets[index], completedAt: null });
                    queue.dismissRefusal();
                    setRest(null);
                    setFocusId(exercise.id);
                    setSelectedSetId(exercise.sets[index].id);
                  }}
                >
                  Edit and retry
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive rounded-full"
                  onClick={() => {
                    const { exercise, index } = refusedAt;
                    const set = exercise.sets[index];
                    replaceLocally(exercise.id, {
                      ...set, weight: "", reps: "", duration: "", distance: "", completedAt: null,
                    });
                    queue.dismissRefusal();
                    setRest(null);
                  }}
                >
                  Undo this set
                </Button>
              </div>
            </div>
          </div>
        ) : saveState.error ? (
          <Alert variant="destructive">
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>A change was not accepted: {saveState.error}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => queue.dismissRefusal()}>
                Dismiss
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {saveState.status === "unsaved" && phase !== "refused" ? (
          <div className="bg-warning/12 flex gap-3 rounded-2xl px-4 py-3 text-sm">
            <CloudOff className="text-warning mt-0.5 size-5 shrink-0" aria-hidden />
            <p>
              <b className="font-semibold">No connection.</b>{" "}
              {saveState.pending === 1
                ? "1 change is kept on this phone and will save on its own."
                : `${saveState.pending} changes are kept on this phone and will save on their own.`}{" "}
              Keep training.
            </p>
          </div>
        ) : null}

        {restOver && phase === "ready" && !correcting && target ? (
          <p role="status" className="bg-volt-soft text-volt rounded-2xl px-4 py-2.5 text-sm font-semibold">
            Rest over · set {targetIndex + 1} ready
          </p>
        ) : null}

        {phase === "all-done" ? (
          <div className="bg-card grid justify-items-center gap-2 rounded-2xl px-5 py-7 text-center">
            <span className="bg-volt-soft text-volt flex size-14 items-center justify-center rounded-full">
              <Check className="size-7" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold">Every planned set is logged</h2>
            <p className="text-muted-foreground max-w-[30ch] text-sm">
              {saveState.pending > 0
                ? `${saveState.pending} ${saveState.pending === 1 ? "set is" : "sets are"} still on this phone. Finish is offered once ${saveState.pending === 1 ? "it has" : "they have"} saved.`
                : "Everything is saved. Finish to see the summary and any records."}
            </p>
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="bg-card grid justify-items-center gap-3 rounded-2xl px-5 py-8 text-center">
            <p className="text-muted-foreground text-sm">No exercises in this workout yet.</p>
            <Button type="button" variant="volt" className="rounded-full" onClick={() => setPicker({ replaceId: null })}>
              <Plus aria-hidden /> Add exercise
            </Button>
          </div>
        ) : null}

        {exerciseCard}

        {others.length > 0 ? (
          <section aria-labelledby="workout-list" className="pt-2">
            <h2 id="workout-list" className="eyebrow px-1 pb-2">
              This workout · {items.length} exercises
            </h2>
            <ul className="bg-card divide-border/70 divide-y rounded-2xl">
              {others.map((exercise) => {
                const done = exercise.sets.filter((s) => s.completedAt).length;
                const all = exercise.sets.length > 0 && done === exercise.sets.length;
                const number = items.indexOf(exercise) + 1;
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusId(exercise.id);
                        setSelectedSetId(null);
                      }}
                      className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left"
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                          all ? "bg-volt text-volt-foreground" : "ring-planned text-muted-foreground ring-[1.75px] ring-inset",
                        )}
                      >
                        {all ? <Check className="size-4" strokeWidth={2.75} aria-hidden /> : number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{exercise.name}</span>
                        <span className="text-muted-foreground block truncate text-[0.8125rem]">
                          {all
                            ? `Done · ${exercise.sets.length} ${exercise.sets.length === 1 ? "set" : "sets"}`
                            : `${done} of ${exercise.sets.length} sets${exercise === current ? " · next up" : ""}`}
                        </span>
                      </span>
                      <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {items.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full rounded-2xl"
            onClick={() => setPicker({ replaceId: null })}
          >
            <Plus aria-hidden /> Add exercise
          </Button>
        ) : null}

        {notesOpen || notes ? (
          <div className="space-y-1.5 pt-2">
            <label htmlFor="session-notes" className="eyebrow">Session notes</label>
            <Textarea
              id="session-notes"
              value={notes}
              maxLength={2000}
              placeholder="How it went, anything to remember next time"
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        ) : null}

        {error ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
      </div>
    );

    if (phase === "refused" && refusedAt) {
      dock = null;
    } else if (correcting && focused && target) {
      dock = (
        <Button
          type="button"
          variant="secondary"
          className="h-[3.625rem] w-full rounded-2xl text-base"
          onClick={() => setSelectedSetId(null)}
        >
          <Check aria-hidden /> Done correcting set {targetIndex + 1}
        </Button>
      );
    } else if (phase === "saving") {
      const id = setIdOf(justCompleted);
      const where = items.flatMap((e) => e.sets.map((s, i) => ({ s, i }))).find(({ s }) => s.id === id);
      dock = (
        <Button type="button" variant="volt" disabled aria-live="polite" className="h-[3.625rem] w-full rounded-2xl text-base">
          <Spinner className="size-5" /> Saving set {where ? where.i + 1 : ""}…
        </Button>
      );
    } else if (phase === "all-done") {
      dock = (
        <>
          {saveState.status === "unsaved" ? (
            <Button type="button" variant="secondary" className="w-full rounded-2xl" onClick={() => queue.retry()}>
              <CloudOff aria-hidden /> Try sending now
            </Button>
          ) : null}
          <PendingButton
            type="button"
            variant="volt"
            className="h-[3.625rem] w-full rounded-2xl text-base"
            disabled={saveState.pending > 0}
            pending={finishing}
            pendingLabel="Finishing…"
            onClick={() => void finish()}
          >
            {saveState.pending > 0 ? (
              <>
                <Spinner className="size-5" /> Waiting for {saveState.pending}{" "}
                {saveState.pending === 1 ? "set" : "sets"} to save
              </>
            ) : (
              <>
                <Flag aria-hidden /> Finish workout
              </>
            )}
          </PendingButton>
        </>
      );
    } else if (focused && target && record) {
      dock = (
        <Button
          type="button"
          variant="volt"
          className="h-[3.625rem] w-full rounded-2xl text-base"
          disabled={record.values === null}
          onClick={() => completeSet(focused, targetIndex)}
        >
          <Check className="size-5" strokeWidth={2.75} aria-hidden />
          <span className="truncate">
            {record.values
              ? `Complete set ${targetIndex + 1} · ${describeSet(focused.measure, record.values, units)}`
              : record.invalid
                ? `Check set ${targetIndex + 1}'s figures`
                : `Enter set ${targetIndex + 1}'s figures`}
          </span>
        </Button>
      );
    } else if (current && focused !== current) {
      dock = (
        <Button
          type="button"
          variant="volt"
          className="h-[3.625rem] w-full rounded-2xl text-base"
          onClick={() => {
            setFocusId(null);
            setSelectedSetId(null);
          }}
        >
          <span className="truncate">Next up: {current.name}</span>
          <ChevronRight aria-hidden />
        </Button>
      );
    } else {
      dock = null;
    }
  }

  return (
    <div
      className="pb-24 lg:mx-auto lg:max-w-xl"
      onFocus={(event) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
          setTyping(true);
        }
      }}
      onBlur={(event) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
          setTyping(false);
        }
      }}
    >
      {header}
      {body}

      {dock && !typing ? <SessionDock>{dock}</SessionDock> : null}

      <Dialog open={confirmFinish} onOpenChange={setConfirmFinish}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Finish this workout?</DialogTitle>
            <DialogDescription>
              {openSets > 0
                ? `${openSets} ${openSets === 1 ? "set is" : "sets are"} not done. Only completed sets are recorded; the others are left out.`
                : "Every set is done. Your history gets the summary and any records."}
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setConfirmFinish(false)}>
              Keep going
            </Button>
            <PendingButton
              type="button"
              variant="volt"
              pending={finishing}
              pendingLabel="Saving and finishing…"
              onClick={() => void finish()}
            >
              Finish workout
            </PendingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard this workout?</DialogTitle>
            <DialogDescription>
              Everything entered in it is deleted and nothing goes to your
              history. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setConfirmDiscard(false)}>
              Keep going
            </Button>
            <PendingButton
              type="button"
              variant="destructive"
              pending={busy === "discard"}
              pendingLabel="Discarding…"
              onClick={() => void discard()}
            >
              Discard
            </PendingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ExercisePickerSheet
        open={picker !== null}
        onOpenChange={(open) => (open ? null : setPicker(null))}
        exercises={catalogueList}
        single={picker?.replaceId != null}
        title={picker?.replaceId != null ? "Replace exercise" : "Add exercises"}
        pending={busy === "picker"}
        onPick={(chosen) => void picked(chosen)}
        onCreated={(exercise) => setCatalogueList((current) => [...current, exercise])}
      />

      {(() => {
        const item = items.find((e) => e.id === alternativeFor) ?? null;
        const base = item ? catalogueList.find((e) => e.id === item.exerciseId) ?? null : null;
        return (
          <AlternativesSheet
            target={item && base ? { ...base, sessionExerciseId: item.id } : null}
            doneSets={item ? item.sets.filter((set) => set.completedAt).length : 0}
            sessionName={session.name}
            catalogue={catalogueList}
            pending={busy === "picker"}
            onOpenChange={(open) => (open ? null : setAlternativeFor(null))}
            onReplace={(exercise) => void picked([exercise], { replaceId: item?.id ?? null })}
            onAdd={(exercise) => void picked([exercise], { replaceId: null })}
          />
        );
      })()}
    </div>
  );
}

/**
 * The exercise on screen: where it sits in the workout, its name (up to two
 * lines), the plan and last time, its sets — and whatever the set being
 * worked on needs, passed in as children.
 */
function ExerciseCard({
  exercise,
  index,
  count,
  units,
  last,
  setNumber,
  rows,
  onSelect,
  onAlternative,
  onReplace,
  onNote,
  onRemoveLastSet,
  onRemove,
  noteOpen,
  onNoteSave,
  children,
}: {
  exercise: DraftExercise;
  index: number;
  count: number;
  units: UnitSystem;
  last: ExerciseSessionRecord | null;
  /** The set the editor holds, for "Back to set N" on the details page. */
  setNumber: number;
  rows: SetRow[];
  onSelect: (setId: number) => void;
  onAlternative: () => void;
  onReplace: () => void;
  onNote: () => void;
  onRemoveLastSet: () => void;
  onRemove: () => void;
  noteOpen: boolean;
  onNoteSave: (value: string | null) => void;
  children: React.ReactNode;
}) {
  const target = [
    describeRepTarget(exercise.repMin, exercise.repMax),
    exercise.targetWeightKg === null ? null : formatWeight(exercise.targetWeightKg, units),
  ].filter(Boolean).join(" · ");
  const convention = exercise.measure === "weight_reps" ? loadConvention(exercise) : null;
  const details = `/training/exercises/${exercise.exerciseId}?from=session${setNumber > 0 ? `&set=${setNumber}` : ""}`;

  return (
    <section className="bg-card grid gap-4 rounded-3xl p-4" aria-labelledby={`exercise-${exercise.id}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">
            Exercise {index + 1} of {count}
          </p>
          <h2
            id={`exercise-${exercise.id}`}
            className="mt-0.5 line-clamp-2 text-[1.375rem] leading-tight font-semibold tracking-[-0.025em]"
          >
            {exercise.name}
          </h2>
          <p className="text-muted-foreground mt-1 text-[0.8125rem]">
            {[target ? `Plan ${target}` : null, convention].filter(Boolean).join(" · ") || "No target set"}
          </p>
          <p className="text-muted-foreground text-[0.8125rem] tabular-nums">
            Last time:{" "}
            {last && last.sets.length > 0 ? summariseSets(exercise.measure, last.sets, units) : "first time"}
          </p>
        </div>
        <Link
          href={details}
          aria-label={`About ${exercise.name}`}
          className="bg-muted flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <Info className="size-5" aria-hidden />
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Options for ${exercise.name}`}
            className="bg-muted flex size-11 shrink-0 items-center justify-center rounded-full"
          >
            <EllipsisVertical className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuItem onSelect={onAlternative}>
              <Repeat aria-hidden /> Find an alternative
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onReplace}>
              <Repeat aria-hidden /> Replace with any exercise
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onNote}>
              <NotebookPen aria-hidden /> Add a note
            </DropdownMenuItem>
            {exercise.sets.length > 0 ? (
              <DropdownMenuItem onSelect={onRemoveLastSet}>
                <Minus aria-hidden /> Remove last set
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onRemove}>
              <Trash2 aria-hidden /> Remove from workout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {rows.length > 0 ? (
        <SetRows rows={rows} exerciseName={exercise.name} onSelect={onSelect} />
      ) : (
        <p className="text-muted-foreground text-sm">No sets. Add one below.</p>
      )}

      {children}

      {noteOpen ? (
        <Input
          aria-label={`Note for ${exercise.name}`}
          defaultValue={exercise.notes ?? ""}
          maxLength={500}
          placeholder="Note for this exercise"
          onBlur={(event) => onNoteSave(event.target.value.trim() || null)}
        />
      ) : null}
    </section>
  );
}

type Column = { field: DraftField; label: string; mode: "decimal" | "numeric" | "text" };

function columnsFor(measure: Measure): Column[] {
  switch (measure) {
    case "weight_reps":
      return [
        { field: "weight", label: "Weight", mode: "decimal" },
        { field: "reps", label: "Reps", mode: "numeric" },
      ];
    case "reps":
      return [{ field: "reps", label: "Reps", mode: "numeric" }];
    case "duration":
      return [{ field: "duration", label: "Time", mode: "text" }];
    case "distance_duration":
      return [
        { field: "distance", label: "Distance", mode: "decimal" },
        { field: "duration", label: "Time", mode: "text" },
      ];
  }
}

/**
 * The set being worked on: a stepper per figure, and "Reuse" for last
 * time's same set. Reusing copies figures in; it never completes anything
 * — only the Complete button does. A saved set opened here is corrected in
 * place: each change is saved as it is made.
 */
function SetEditor({
  exercise,
  draft,
  index,
  units,
  correcting,
  locked,
  suggested,
  last,
  lastDate,
  onChange,
  onUndo,
}: {
  exercise: DraftExercise;
  draft: SetDraft;
  index: number;
  units: UnitSystem;
  correcting: boolean;
  locked: boolean;
  suggested: Pick<SetDraft, DraftField> | null;
  last: SetValues | null;
  lastDate: string | null;
  onChange: (draft: SetDraft) => void;
  onUndo: () => void;
}) {
  const columns = columnsFor(exercise.measure);
  const invalid = fromDraft(draft, exercise.measure, units) === null;
  const convention = exercise.measure === "weight_reps" ? loadConvention(exercise) : null;
  const plan = describeRepTarget(exercise.repMin, exercise.repMax);

  const caption = (field: DraftField): string | null => {
    switch (field) {
      case "weight":
        return `${weightUnit(units)}${convention?.startsWith("Weight of one") ? " · each" : convention?.startsWith("Total") ? " · total" : ""}`;
      case "reps":
        return plan ? `plan ${plan.replace(/ reps?$/, "")}` : "reps";
      case "duration":
        return "min:sec";
      case "distance":
        return distanceUnit(units);
    }
  };
  const stepLabel = (field: DraftField) => {
    const size = stepSize(field, units);
    switch (field) {
      case "weight":
        return `${size} ${weightUnit(units)}`;
      case "reps":
        return "One rep";
      case "duration":
        return `${size} seconds`;
      case "distance":
        return `${size} ${distanceUnit(units)}`;
    }
  };

  const lastText = last ? describeSet(exercise.measure, last, units) : null;

  return (
    <div className="grid gap-3">
      {correcting ? (
        <div className="bg-muted flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm">
          <span>
            <b className="font-semibold">Correcting set {index + 1}.</b> Changes save as you make them.
          </span>
          <Button type="button" variant="ghost" size="sm" className="text-volt shrink-0" onClick={onUndo}>
            Mark not done
          </Button>
        </div>
      ) : null}
      <div className={cn("grid gap-2.5", columns.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
        {columns.map((column) => (
          <Stepper
            key={column.field}
            id={`set-${draft.id}-${column.field}`}
            label={column.label}
            caption={caption(column.field)}
            value={draft[column.field]}
            placeholder={suggested?.[column.field] || (column.field === "duration" ? "0:00" : "–")}
            inputMode={column.mode}
            invalid={invalid}
            disabled={locked}
            stepLabel={stepLabel(column.field)}
            onChange={(value) => onChange({ ...draft, [column.field]: value })}
            onStep={(direction) =>
              onChange({
                ...draft,
                [column.field]: stepField(column.field, draft[column.field], suggested?.[column.field] ?? "", direction, units),
              })
            }
          />
        ))}
      </div>
      {last && lastText && !correcting ? (
        <div className="bg-muted flex items-center justify-between gap-3 rounded-[0.875rem] py-2 pr-2 pl-3.5">
          <span className="text-muted-foreground text-[0.8125rem] leading-tight">
            Last time
            {lastDate ? (
              <>
                <br />
                {new Date(lastDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </>
            ) : null}
          </span>
          <Button
            type="button"
            variant="ghost"
            disabled={locked}
            className="bg-card text-volt min-h-10 shrink-0 rounded-[0.6875rem] px-3"
            onClick={() => onChange({ ...draft, ...valuesToText(last, units) })}
          >
            <Repeat aria-hidden /> Reuse {lastText}
          </Button>
        </div>
      ) : null}
      {invalid ? (
        <p className="text-destructive text-sm" role="alert">
          A figure here is not a number this set can hold — check it.
        </p>
      ) : null}
    </div>
  );
}

/** "82.5 kg × 7 · 6 · 6 · 5": last time's sets, the load said once when it held. */
function summariseSets(measure: Measure, sets: readonly SetValues[], units: UnitSystem): string {
  if (measure === "weight_reps" && sets.every((set) => set.weightKg === sets[0].weightKg)) {
    const first = sets[0];
    if (first.weightKg !== null) {
      return `${formatWeight(first.weightKg, units)} × ${sets.map((set) => set.reps ?? "—").join(" · ")}`;
    }
  }
  return sets.map((set) => describeSet(measure, set, units)).join(" · ");
}
