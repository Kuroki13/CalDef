import { describe, expect, it } from "vitest";

import { liftStrength, mostLogged } from "@/lib/training/lifts";
import type { ExerciseSessionRecord } from "@/lib/training/metrics";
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

const record = (sessionId: number, date: string, sets: [number | null, number | null, boolean][]): ExerciseSessionRecord => ({
  sessionId,
  date,
  sets: sets.map(([weightKg, reps, done]) => ({
    weightKg, reps, durationS: null, distanceM: null, completedAt: done ? date : null,
  })),
});

describe("a lift's strength", () => {
  it("takes the best estimated 1RM per session, oldest first, and the highest overall", () => {
    const strength = liftStrength("weight_reps", [
      record(2, "2026-12-03T10:00:00Z", [[80, 8, true], [85, 3, true]]),
      record(1, "2026-12-01T10:00:00Z", [[80, 6, true], [100, 5, false]]),
    ]);
    expect(strength.series).toEqual([96, 80 * (1 + 8 / 30)]);
    expect(strength.e1rmKg).toBeCloseTo(101.33, 2);
    // Heaviest completed set: an unfinished one is not a best.
    expect(strength.best?.weightKg).toBe(85);
  });

  it("leaves out sessions with nothing to estimate, and keeps the last points", () => {
    const many = Array.from({ length: 10 }, (_, i) =>
      record(i, `2026-11-${String(i + 10).padStart(2, "0")}T10:00:00Z`, [[60 + i, 1, true]]),
    );
    const strength = liftStrength("weight_reps", [...many, record(99, "2026-12-01T10:00:00Z", [[null, 10, true]])], 8);
    expect(strength.series).toEqual([62, 63, 64, 65, 66, 67, 68, 69]);
  });

  it("has no 1RM for a lift that is not weight × reps", () => {
    const strength = liftStrength("reps", [record(1, "2026-12-01T10:00:00Z", [[null, 20, true]])]);
    expect(strength.e1rmKg).toBeNull();
    expect(strength.series).toEqual([20]);
  });
});
