import { describe, expect, it } from "vitest";

import { sessionPhase, setIdOf, setKey, setState } from "@/lib/training/session-flow";

const queue = (over: Partial<{ status: "saved" | "saving" | "unsaved"; waiting: string[]; refused: string | null }> = {}) => ({
  status: "saved" as const,
  waiting: [] as string[],
  refused: null as string | null,
  ...over,
});

describe("set states", () => {
  it("calls a completed set saved only when nothing for it is waiting", () => {
    expect(setState({ setId: 1, completed: true, isNow: false, queue: queue() })).toBe("saved");
    expect(
      setState({ setId: 1, completed: true, isNow: false, queue: queue({ status: "saving", waiting: ["set:1"] }) }),
    ).toBe("saving");
    expect(
      setState({ setId: 1, completed: true, isNow: false, queue: queue({ status: "unsaved", waiting: ["set:1"] }) }),
    ).toBe("waiting");
  });

  it("puts a refusal above everything, and tells now from planned", () => {
    expect(setState({ setId: 2, completed: true, isNow: false, queue: queue({ refused: "set:2" }) })).toBe("refused");
    expect(setState({ setId: 3, completed: false, isNow: true, queue: queue() })).toBe("now");
    expect(setState({ setId: 3, completed: false, isNow: false, queue: queue() })).toBe("planned");
  });

  it("round-trips the queue key", () => {
    expect(setIdOf(setKey(42))).toBe(42);
    expect(setIdOf("notes")).toBeNull();
    expect(setIdOf(null)).toBeNull();
  });
});

describe("session phase", () => {
  const base = { justCompleted: null, refusedSetKnown: false, queue: queue(), rest: null, now: 1_000, hasOpenSet: true };

  it("is ready with an open set and nothing else going on", () => {
    expect(sessionPhase(base)).toBe("ready");
    expect(sessionPhase({ ...base, hasOpenSet: false })).toBe("all-done");
  });

  it("locks while the set just completed is being sent", () => {
    const q = queue({ status: "saving", waiting: ["set:7"] });
    expect(sessionPhase({ ...base, justCompleted: "set:7", queue: q })).toBe("saving");
    // Another set's save does not lock the screen.
    expect(sessionPhase({ ...base, justCompleted: "set:8", queue: q })).toBe("ready");
  });

  it("moves on to the rest when the send fails — the set is kept on the phone", () => {
    const q = queue({ status: "unsaved", waiting: ["set:7"] });
    const rest = { endsAt: 5_000, totalSeconds: 90, sessionExerciseId: 1 };
    expect(sessionPhase({ ...base, justCompleted: "set:7", queue: q, rest })).toBe("resting");
  });

  it("rests until the end time, or while paused, and never offers Complete then", () => {
    const rest = { endsAt: 5_000, totalSeconds: 90, sessionExerciseId: 1 };
    expect(sessionPhase({ ...base, rest })).toBe("resting");
    expect(sessionPhase({ ...base, rest, now: 5_000 })).toBe("ready");
    expect(sessionPhase({ ...base, rest: { ...rest, pausedRemaining: 30 }, now: 9_000 })).toBe("resting");
  });

  it("stops on a refusal for a set still on screen", () => {
    const q = queue({ refused: "set:3" });
    const rest = { endsAt: 5_000, totalSeconds: 90, sessionExerciseId: 1 };
    expect(sessionPhase({ ...base, queue: q, refusedSetKnown: true, rest })).toBe("refused");
    expect(sessionPhase({ ...base, queue: q, refusedSetKnown: false })).toBe("ready");
  });
});
