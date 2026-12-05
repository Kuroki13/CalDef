import { describe, expect, it } from "vitest";

import { mostLogged } from "@/lib/training/lifts";
import type { SessionExercise, WorkoutSession } from "@/lib/training/types";

const exercise = (exerciseId: number, name: string, done: boolean): SessionExercise => ({
  id: exerciseId * 100,
  exerciseId,
  name,
  measure: "weight_reps",
  muscleGroup: "chest",
  equipment: "barbell",
  position: 0,
  restSeconds: 90,
  repMin: null,
  repMax: null,
  targetWeightKg: null,
  notes: null,
  sets: [{ id: 1, position: 0, weightKg: 80, reps: 5, durationS: null, distanceM: null, completedAt: done ? "2026-12-01T10:00:00Z" : null }],
});

const session = (id: number, startedAt: string, exercises: SessionExercise[], status: WorkoutSession["status"] = "completed"): WorkoutSession => ({
  id, name: "S", status, startedAt, endedAt: null, notes: null, templateId: null, scheduleId: null, exercises,
});

describe("most logged lifts", () => {
  it("ranks by sessions with a completed set, then by how recent", () => {
    const lifts = mostLogged([
      session(1, "2026-12-01T10:00:00Z", [exercise(1, "Bench", true), exercise(2, "Squat", true)]),
      session(2, "2026-12-03T10:00:00Z", [exercise(1, "Bench press", true), exercise(3, "Row", true)]),
      session(3, "2026-12-04T10:00:00Z", [exercise(2, "Squat", false)]),
    ]);
    expect(lifts.map((l) => [l.exerciseId, l.sessions])).toEqual([[1, 2], [3, 1], [2, 1]]);
    // The latest name is kept.
    expect(lifts[0].name).toBe("Bench press");
  });

  it("ignores a session in progress, and stops at the limit", () => {
    const lifts = mostLogged(
      [
        session(1, "2026-12-01T10:00:00Z", [exercise(1, "A", true), exercise(2, "B", true)]),
        session(2, "2026-12-05T10:00:00Z", [exercise(3, "C", true)], "in_progress"),
      ],
      1,
    );
    expect(lifts.map((l) => l.exerciseId)).toEqual([1]);
  });
});
