/**
 * "Your lifts": the exercises someone actually does, for the top of the
 * library (CalDef 2.0, DESIGN_DIRECTION §7 "Library").
 *
 * Ranked by how many recent sessions logged at least one completed set of
 * the exercise, then by how recently. Keyed on the exercise id, so a
 * variant or another machine is its own lift. Pure; the page reads the
 * sessions and each lift's full history.
 */

import {
  type DoneSet,
  type ExerciseSessionRecord,
  bestSet,
  estimatedOneRepMaxKg,
  isDone,
  progressSeries,
} from "@/lib/training/metrics";
import type { Measure, WorkoutSession } from "@/lib/training/types";

export type LiftUsage = {
  exerciseId: number;
  name: string;
  measure: Measure;
  /** Sessions (of those given) with a completed set of it. */
  sessions: number;
  /** When it was last done, ISO. */
  lastAt: string;
};

export function mostLogged(sessions: readonly WorkoutSession[], limit = 3): LiftUsage[] {
  const byId = new Map<number, LiftUsage>();
  for (const session of sessions) {
    if (session.status !== "completed") continue;
    for (const exercise of session.exercises) {
      if (!exercise.sets.some(isDone)) continue;
      const seen = byId.get(exercise.exerciseId);
      if (!seen) {
        byId.set(exercise.exerciseId, {
          exerciseId: exercise.exerciseId,
          name: exercise.name,
          measure: exercise.measure,
          sessions: 1,
          lastAt: session.startedAt,
        });
      } else {
        seen.sessions += 1;
        if (session.startedAt > seen.lastAt) {
          seen.lastAt = session.startedAt;
          seen.name = exercise.name;
        }
      }
    }
  }
  return [...byId.values()]
    .sort((a, b) => b.sessions - a.sessions || b.lastAt.localeCompare(a.lastAt) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export type LiftStrength = {
  /**
   * The highest estimated one-rep max of any completed set (Epley), for a
   * weight × reps exercise; null otherwise, or when no set qualifies.
   */
  e1rmKg: number | null;
  /** The best completed set of the whole history, by the measure's own rule. */
  best: DoneSet | null;
  /**
   * One figure per session, oldest first, the last `points` sessions: the
   * session's best estimated 1RM for weight × reps, else the measure's
   * headline (most reps, longest, furthest). For a sparkline, never for
   * comparing one exercise with another.
   */
  series: number[];
};

export function liftStrength(
  measure: Measure,
  records: readonly ExerciseSessionRecord[],
  points = 8,
): LiftStrength {
  const sets = records.flatMap((record) => record.sets).filter(isDone);
  const best = bestSet(measure, sets);
  if (measure !== "weight_reps") {
    const series = progressSeries(measure, records).map((p) => p.value);
    return { e1rmKg: null, best, series: series.slice(-points) };
  }
  const perSession = [...records]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((record) => {
      const values = record.sets
        .filter(isDone)
        .map((set) => estimatedOneRepMaxKg(set.weightKg, set.reps))
        .filter((v): v is number => v !== null);
      return values.length > 0 ? [Math.max(...values)] : [];
    });
  return {
    e1rmKg: perSession.length > 0 ? Math.max(...perSession) : null,
    best,
    series: perSession.slice(-points),
  };
}
