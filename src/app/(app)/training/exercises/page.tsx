import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ExerciseLibrary, type YourLift } from "@/components/training/exercise-library";
import { getAccountSetup } from "@/lib/profile";
import { describeSet } from "@/lib/training/format";
import { mostLogged } from "@/lib/training/lifts";
import { bestSet } from "@/lib/training/metrics";
import { getExerciseHistory, listCompletedSessions, listExercises } from "@/lib/training/store";

export const metadata: Metadata = { title: "Exercises · CalDef" };

/**
 * The library (CalDef 2.0, V3): your lifts first — the exercises you do
 * most, with your best set of each — then the whole catalogue, searchable
 * in English or French, accents ignored. No media yet: that ships later,
 * from licensed sources only (DESIGN_DIRECTION §9).
 */
export default async function ExercisesPage() {
  const { profile } = await getAccountSetup();
  if (!profile) return null;

  const [exercises, recent] = await Promise.all([listExercises(), listCompletedSessions(30)]);
  const own = exercises.filter((exercise) => exercise.custom).length;

  // Most logged across the last 30 sessions; each one's best set from its
  // whole history, so "best" is never only "best lately".
  const usage = mostLogged(recent, 3);
  const histories = await Promise.all(usage.map((lift) => getExerciseHistory(lift.exerciseId)));
  const lifts: YourLift[] = usage.map((lift, i) => {
    const best = bestSet(lift.measure, histories[i].flatMap((record) => record.sets));
    return {
      exerciseId: lift.exerciseId,
      name: lift.name,
      best: best ? describeSet(lift.measure, best, profile.unit_system) : null,
    };
  });

  return (
    <div className="space-y-5 lg:max-w-3xl">
      <PageHeader
        back={{ fallback: "/training" }}
        eyebrow="Training"
        title="Exercises"
        description={`${exercises.length - own} in the catalogue${own > 0 ? `, ${own} of your own` : ""}.`}
      />
      <ExerciseLibrary exercises={exercises} lifts={lifts} />
    </div>
  );
}
