/**
 * The live workout's states (CalDef 2.0, DESIGN_DIRECTION §0 "Live workout
 * states"), decided from facts the screen already has — the save queue's
 * state, the rest timer and the clock. No new subsystem: this only names
 * what those facts mean, so the screen and its tests agree.
 *
 *   ready     a set can be completed — the one primary action
 *   saving    the set just completed is on its way; Complete is locked
 *   resting   the timer is the screen; "Skip rest" is the primary action,
 *             and nothing can be completed
 *   refused   the server said no to a save; nothing moves on until it is
 *             edited and retried, or undone
 *   all-done  no set is left open; Finish is offered once nothing waits
 *
 * A set can therefore never be completed before it is performed: during a
 * rest there is no Complete button at all.
 */

import type { QueueState } from "@/lib/training/save-queue";
import { isPaused, type RestTimer } from "@/lib/training/timer";

export type SessionPhase = "ready" | "saving" | "resting" | "refused" | "all-done";

/** One set row's state, said in a word and a shape as well as a colour. */
export type SetState = "saved" | "saving" | "waiting" | "refused" | "now" | "planned";

export const SET_STATE_LABEL: Record<SetState, string> = {
  saved: "Saved",
  saving: "Saving…",
  waiting: "Waiting to sync",
  refused: "Not saved",
  now: "Now",
  planned: "Planned",
};

/** The queue key a set is saved under. */
export const setKey = (setId: number) => `set:${setId}`;

/** The set id a queue key stands for, or null for anything else. */
export function setIdOf(key: string | null): number | null {
  if (!key?.startsWith("set:")) return null;
  const id = Number(key.slice(4));
  return Number.isInteger(id) && id > 0 ? id : null;
}

type QueueFacts = Pick<QueueState, "status" | "waiting" | "refused">;

/**
 * A completed set is "Saved" only when nothing for it is waiting; while it
 * is, it is "Saving…" — or "Waiting to sync" once a send has failed and the
 * queue holds it on this phone. A refusal outranks everything.
 */
export function setState({
  setId,
  completed,
  isNow,
  queue,
}: {
  setId: number;
  completed: boolean;
  isNow: boolean;
  queue: QueueFacts;
}): SetState {
  const key = setKey(setId);
  if (queue.refused === key) return "refused";
  if (completed) {
    if (!queue.waiting.includes(key)) return "saved";
    return queue.status === "unsaved" ? "waiting" : "saving";
  }
  return isNow ? "now" : "planned";
}

export function sessionPhase({
  justCompleted,
  refusedSetKnown,
  queue,
  rest,
  now,
  hasOpenSet,
}: {
  /** The key of the set completed last, while its first send is out. */
  justCompleted: string | null;
  /** The refusal is for a set still on screen (not one since removed). */
  refusedSetKnown: boolean;
  queue: QueueFacts;
  rest: RestTimer | null;
  now: number;
  hasOpenSet: boolean;
}): SessionPhase {
  if (queue.refused !== null && refusedSetKnown) return "refused";
  if (
    justCompleted !== null &&
    queue.status === "saving" &&
    queue.waiting.includes(justCompleted)
  ) {
    return "saving";
  }
  if (rest && (isPaused(rest) || now < rest.endsAt)) return "resting";
  return hasOpenSet ? "ready" : "all-done";
}
