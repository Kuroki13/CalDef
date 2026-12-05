/**
 * The session capsule (CalDef 2.0, DESIGN_DIRECTION §0 and §5): one row of
 * the tab bar that says where the workout is and takes you back to it.
 *
 * It READS state and never writes any. Its facts come from two places:
 *
 *   the server   the session's exercises and which sets are completed
 *   this device  what the session screen keeps in storage — saves not yet
 *                sent (`save-queue.ts`) and a running rest timer
 *
 * A set saved on this phone but not yet on the server counts as done for
 * "where am I", and as waiting for "is it safe" — the capsule never calls a
 * set saved that the server has not stored.
 *
 * Pure: the component reads storage and the clock and passes them in.
 */

import { elapsedSeconds, restRemaining, type RestTimer } from "@/lib/training/timer";
import type { WorkoutSession } from "@/lib/training/types";

/** What the server sends to the shell about the session in progress. */
export type CapsuleSession = {
  id: number;
  name: string;
  startedAt: string;
  exercises: { id: number; name: string; sets: { id: number; done: boolean }[] }[];
};

export function toCapsuleSession(session: WorkoutSession): CapsuleSession {
  return {
    id: session.id,
    name: session.name,
    startedAt: session.startedAt,
    exercises: session.exercises.map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      sets: exercise.sets.map((set) => ({ id: set.id, done: set.completedAt !== null })),
    })),
  };
}

/** One unsent save, as the session screen stores it. */
type Unsent = { setId: number; completed: boolean };

/**
 * The session screen's queue, as stored: `[key, SetInput][]`. Anything
 * unreadable is treated as nothing waiting rather than as an error — the
 * session screen, not the capsule, is where a save is dealt with.
 */
export function parseUnsent(raw: string | null): Unsent[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const out: Unsent[] = [];
    for (const entry of value) {
      const input = Array.isArray(entry) ? (entry[1] as Record<string, unknown> | undefined) : undefined;
      if (!input || typeof input.setId !== "number") continue;
      out.push({ setId: input.setId, completed: typeof input.completedAt === "string" });
    }
    return out;
  } catch {
    return [];
  }
}

export type CapsuleView = {
  /** Drives the dot and the right-hand figure. */
  mode: "training" | "resting" | "all-done";
  /** First line: where the workout is. */
  title: string;
  /** Second line: the workout's name, or what is waiting to sync. */
  detail: string;
  /** Sets kept on this phone that the server has not stored yet. */
  waiting: number;
  /** Seconds: rest left while resting, otherwise time since the start. */
  seconds: number;
};

/**
 * Where the workout is, the way the session screen decides it: the current
 * exercise is the first one with a set not completed, and the set is its
 * first set not completed.
 */
export function capsuleView({
  session,
  unsent,
  rest,
  now,
}: {
  session: CapsuleSession;
  unsent: Unsent[];
  rest: RestTimer | null;
  now: number;
}): CapsuleView {
  const local = new Map(unsent.map((u) => [u.setId, u.completed]));
  const isDone = (set: { id: number; done: boolean }) => local.get(set.id) ?? set.done;

  const waiting = unsent.length;
  const elapsed = elapsedSeconds(session.startedAt, now);
  const detailFor = (fallback: string) =>
    waiting > 0
      ? `${waiting} ${waiting === 1 ? "set" : "sets"} waiting to sync`
      : fallback;

  const index = session.exercises.findIndex((e) => e.sets.some((set) => !isDone(set)));
  if (index < 0) {
    return {
      mode: "all-done",
      title: session.exercises.length ? "All planned sets logged" : session.name,
      detail: detailFor("Finish when you are ready"),
      waiting,
      seconds: elapsed,
    };
  }

  const exercise = session.exercises[index];
  const setIndex = exercise.sets.findIndex((set) => !isDone(set));
  const setLine = `set ${setIndex + 1} of ${exercise.sets.length}`;

  const left = rest ? restRemaining(rest, now) : 0;
  if (rest && left > 0) {
    return {
      mode: "resting",
      title: `Rest · next: ${exercise.name}, ${setLine}`,
      detail: detailFor(session.name),
      waiting,
      seconds: left,
    };
  }

  return {
    mode: "training",
    title: `${exercise.name} · ${setLine}`,
    detail: detailFor(`${session.name} · tap to return`),
    waiting,
    seconds: elapsed,
  };
}
