import { describe, expect, it } from "vitest";

import { capsuleView, parseUnsent, type CapsuleSession } from "@/lib/training/capsule";

const START = "2026-12-05T10:00:00.000Z";
const T0 = Date.parse(START);

function session(done: boolean[][]): CapsuleSession {
  let id = 1;
  return {
    id: 7,
    name: "Push A",
    startedAt: START,
    exercises: done.map((sets, i) => ({
      id: 100 + i,
      name: ["Bench press", "Overhead press", "Dips"][i],
      sets: sets.map((d) => ({ id: id++, done: d })),
    })),
  };
}

describe("capsuleView", () => {
  it("names the first exercise with an open set, and that set", () => {
    const view = capsuleView({
      session: session([[true, true, true], [true, false, false]]),
      unsent: [],
      rest: null,
      now: T0 + 754_000,
    });
    expect(view).toEqual({
      mode: "training",
      title: "Overhead press · set 2 of 3",
      detail: "Push A · tap to return",
      waiting: 0,
      seconds: 754,
    });
  });

  it("counts a set completed on this phone but not yet stored", () => {
    // Set 5 is the second set of Overhead press: done locally, not on the server.
    const view = capsuleView({
      session: session([[true, true, true], [true, false, false]]),
      unsent: [{ setId: 5, completed: true }],
      rest: null,
      now: T0,
    });
    expect(view.title).toBe("Overhead press · set 3 of 3");
    // …and says it is waiting, never that it is saved.
    expect(view.detail).toBe("1 set waiting to sync");
    expect(view.waiting).toBe(1);
  });

  it("lets an unsent un-tick reopen a set", () => {
    const view = capsuleView({
      session: session([[true, true]]),
      unsent: [{ setId: 2, completed: false }],
      rest: null,
      now: T0,
    });
    expect(view.title).toBe("Bench press · set 2 of 2");
  });

  it("shows the rest countdown and the next set while resting", () => {
    const view = capsuleView({
      session: session([[true, false]]),
      unsent: [{ setId: 1, completed: true }, { setId: 9, completed: false }],
      rest: { endsAt: T0 + 90_000, totalSeconds: 120, sessionExerciseId: 100 },
      now: T0,
    });
    expect(view.mode).toBe("resting");
    expect(view.title).toBe("Rest · next: Bench press, set 2 of 2");
    expect(view.detail).toBe("2 sets waiting to sync");
    expect(view.seconds).toBe(90);
  });

  it("drops back to training once the rest is over", () => {
    const view = capsuleView({
      session: session([[true, false]]),
      unsent: [],
      rest: { endsAt: T0 - 1, totalSeconds: 60, sessionExerciseId: 100 },
      now: T0 + 5_000,
    });
    expect(view.mode).toBe("training");
    expect(view.seconds).toBe(5);
  });

  it("says when every planned set is logged", () => {
    const view = capsuleView({
      session: session([[true], [true]]),
      unsent: [],
      rest: null,
      now: T0 + 60_000,
    });
    expect(view.mode).toBe("all-done");
    expect(view.title).toBe("All planned sets logged");
    expect(view.detail).toBe("Finish when you are ready");
  });

  it("names the workout when it has no exercises yet", () => {
    const view = capsuleView({ session: session([]), unsent: [], rest: null, now: T0 });
    expect(view.title).toBe("Push A");
  });
});

describe("parseUnsent", () => {
  it("reads the session screen's stored queue", () => {
    const raw = JSON.stringify([
      ["set:1", { setId: 1, completedAt: "2026-12-05T10:01:00Z", weightKg: 80 }],
      ["set:2", { setId: 2, completedAt: null }],
    ]);
    expect(parseUnsent(raw)).toEqual([
      { setId: 1, completed: true },
      { setId: 2, completed: false },
    ]);
  });

  it("treats anything unreadable as nothing waiting", () => {
    for (const raw of [null, "", "{", "42", '{"a":1}', '[["k", {"setId":"x"}]]', "[1,2]"]) {
      expect(parseUnsent(raw)).toEqual([]);
    }
  });
});
