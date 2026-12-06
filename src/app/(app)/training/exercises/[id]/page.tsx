import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { structureInstructions } from "@/lib/training/instructions";
import { notFound } from "next/navigation";

import { PageHeader, SectionTitle, Stat } from "@/components/page-header";
import { Alternatives } from "@/components/training/alternatives";
import { ExerciseActions } from "@/components/training/exercise-actions";
import { EditExercise } from "@/components/training/edit-exercise";
import { ProgressChart } from "@/components/training/progress-chart";
import { getAccountSetup } from "@/lib/profile";
import {
  describeSet,
  distanceToDisplay,
  distanceUnit,
  formatClock,
  formatDistance,
  formatWeight,
  weightToDisplay,
  weightUnit,
} from "@/lib/training/format";
import {
  personalRecords,
  progressSeries,
  type PersonalRecord,
} from "@/lib/training/metrics";
import {
  getActiveSession,
  getExercise,
  getExerciseHistory,
  listExercisesByMuscle,
  listTemplates,
} from "@/lib/training/store";
import { loadConvention } from "@/lib/training/metrics";
import {
  EQUIPMENT_LABEL,
  MEASURE_LABEL,
  MUSCLE_LABEL,
  isMuscleGroup,
  type Measure,
} from "@/lib/training/types";
import { dayOf } from "@/lib/training/view";
import type { UnitSystem } from "@/lib/units";

/** The tab is named after the exercise, not "Exercise". */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  const exercise = Number.isInteger(id) && id > 0 ? await getExercise(id) : null;
  return { title: `${exercise?.name ?? "Exercise"} · CalDef` };
}

const RECORD_LABEL: Record<PersonalRecord["kind"], string> = {
  heaviest: "Heaviest set",
  estimated_1rm: "Best 1-rep max",
  best_volume: "Most volume in a session",
  most_reps: "Most reps in a set",
  longest: "Longest",
  furthest: "Furthest",
};

function recordValue(record: PersonalRecord, units: UnitSystem): string {
  switch (record.kind) {
    case "heaviest":
      return `${formatWeight(record.value, units)} × ${record.reps}`;
    case "estimated_1rm":
      return formatWeight(Math.round(record.value * 10) / 10, units);
    case "best_volume":
      return formatWeight(Math.round(record.value), units);
    case "most_reps":
      return `${record.value}`;
    case "longest":
      return formatClock(record.value);
    case "furthest":
      return formatDistance(record.value, units);
  }
}

/** What the chart's axis means for each measure, and how to print it. */
function axis(measure: Measure, units: UnitSystem): { caption: string; format: (v: number) => string } {
  switch (measure) {
    case "weight_reps":
      return {
        caption: `Heaviest completed set of each session, in ${weightUnit(units)}.`,
        format: (v) => String(Number(weightToDisplay(v, units).toFixed(1))),
      };
    case "reps":
      return { caption: "Most reps in one set, each session.", format: (v) => String(Math.round(v)) };
    case "duration":
      return { caption: "Longest set of each session.", format: (v) => formatClock(v) };
    case "distance_duration":
      return {
        caption: `Longest distance of each session, in ${distanceUnit(units)}.`,
        format: (v) => String(Number(distanceToDisplay(v, units).toFixed(1))),
      };
  }
}

/**
 * One exercise: what it is, and the user's own history with it.
 *
 * Everything below the description is computed from completed sets of THIS
 * exercise only. Nothing is compared with another machine or variant, and
 * with no sessions there are no figures — the page says so.
 */
export default async function ExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; set?: string }>;
}) {
  const id = Number((await params).id);
  const query = await searchParams;
  // Opened from the live workout's (i) button: the way back names the set
  // that was being worked on. The number is only a label.
  const fromSession = query.from === "session";
  const setNumber = /^\d{1,2}$/.test(query.set ?? "") ? Number(query.set) : null;
  if (!Number.isInteger(id) || id <= 0) notFound();

  const { profile } = await getAccountSetup();
  if (!profile) return null;
  const units = profile.unit_system;

  const exercise = await getExercise(id);
  if (!exercise) notFound();

  const [history, all, templates, running] = await Promise.all([
    getExerciseHistory(id),
    // Alternatives share the muscle group by rule, so only that group is
    // read — not the whole catalogue on every exercise page.
    listExercisesByMuscle(exercise.muscleGroup),
    listTemplates(),
    getActiveSession(),
  ]);
  const activeSession = running
    ? {
        id: running.id,
        name: running.name,
        includes: running.exercises.some((item) => item.exerciseId === exercise.id),
      }
    : null;
  const convention = exercise.measure === "weight_reps" ? loadConvention(exercise) : null;
  const series = progressSeries(exercise.measure, history);
  const records = personalRecords(exercise.measure, history);
  const { caption, format } = axis(exercise.measure, units);
  const cue = structureInstructions(exercise.instructions);

  return (
    <div className="space-y-7 lg:max-w-3xl">
      {fromSession && activeSession ? (
        <Link
          href="/training/session"
          className="text-volt -mb-4 -ml-1 flex min-h-11 w-fit items-center gap-0.5 pt-2 text-base font-medium"
        >
          <ChevronLeft className="size-6" aria-hidden />
          {setNumber ? `Back to set ${setNumber}` : "Back to the workout"}
        </Link>
      ) : null}
      <PageHeader
        eyebrow={`${MUSCLE_LABEL[exercise.muscleGroup]} · ${EQUIPMENT_LABEL[exercise.equipment]}`}
        title={exercise.name}
        description={
          exercise.archived
            ? "Retired — kept for its history, hidden from the picker."
            : exercise.custom
              ? "Your own exercise. Only you can see it."
              : undefined
        }
      />

      {exercise.archived ? null : (
        <ExerciseActions
          exerciseId={exercise.id}
          activeSession={activeSession}
          templates={templates.map((t) => ({ id: t.id, name: t.name }))}
        />
      )}

      {/* What it is, at a glance: the four facts asked before anything else. */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="eyebrow">Equipment</dt>
          <dd className="mt-0.5 font-semibold">{EQUIPMENT_LABEL[exercise.equipment]}</dd>
        </div>
        <div>
          <dt className="eyebrow">Main muscles</dt>
          <dd className="mt-0.5 font-semibold">{MUSCLE_LABEL[exercise.muscleGroup]}</dd>
        </div>
        <div>
          <dt className="eyebrow">Also works</dt>
          <dd className="mt-0.5 font-semibold">
            {exercise.secondaryMuscles.length > 0
              ? exercise.secondaryMuscles
                  .map((m) => (isMuscleGroup(m) ? MUSCLE_LABEL[m] : m))
                  .join(", ")
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">A set records</dt>
          <dd className="mt-0.5 font-semibold">{MEASURE_LABEL[exercise.measure]}</dd>
        </div>
      </dl>

      <section className="bg-card space-y-4 rounded-2xl p-5 text-sm">
        <h2 className="eyebrow">How to do it</h2>
        {cue.parts.length > 0 ? (
          <div className="space-y-4">
            {cue.parts.map((part, i) => (
              <div key={i}>
                {part.title ? <h3 className="display text-lg">{part.title}</h3> : null}
                <ol className="mt-1 space-y-1.5">
                  {part.steps.map((step, j) => (
                    <li key={j} className="flex gap-3 leading-relaxed">
                      <span className="text-muted-foreground w-4 shrink-0 text-right tabular-nums">
                        {j + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            {cue.tips.length > 0 ? (
              <div className="bg-muted rounded-xl p-3">
                <h3 className="eyebrow">Tips</h3>
                <ul className="mt-1 space-y-1 leading-relaxed">
                  {cue.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground">No written cue for this exercise.</p>
        )}
        {/* Text only, on purpose: no licensed demonstration media exists for
            the catalogue, and a made-up animation could show a movement
            wrongly (spec §16.3). */}
        <dl className="text-muted-foreground grid gap-1.5 border-t pt-3 text-xs">
          <div>
            <dt className="inline font-semibold">A set records: </dt>
            <dd className="inline">
              {MEASURE_LABEL[exercise.measure]}
              {convention ? ` — ${convention}` : ""}
            </dd>
          </div>
          {exercise.aliases.length > 0 ? (
            <div>
              <dt className="inline font-semibold">Also called: </dt>
              <dd className="inline">{exercise.aliases.join(", ")}</dd>
            </div>
          ) : null}
          {exercise.custom ? null : (
            <div>
              <dt className="inline font-semibold">Source: </dt>
              <dd className="inline">
                {exercise.source === "free-exercise-db"
                  ? "free-exercise-db (public domain)"
                  : "written for CalDef"}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {exercise.custom && !exercise.archived ? <EditExercise exercise={exercise} /> : null}

      <section aria-labelledby="progress-heading" className="space-y-3">
        <SectionTitle id="progress-heading">Your progress</SectionTitle>
        {history.length === 0 ? (
          <p className="text-muted-foreground rounded-2xl border border-dashed px-4 py-8 text-center text-sm">
            You have not logged this exercise yet. Its progress and records
            appear after your first finished session.
          </p>
        ) : (
          <div className="bg-card rounded-2xl p-4">
            <ProgressChart points={series} format={format} caption={caption} />
          </div>
        )}
      </section>

      {records.length > 0 ? (
        <section aria-labelledby="records-heading" className="space-y-3">
          <SectionTitle id="records-heading">Personal records</SectionTitle>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 bg-card rounded-2xl p-4">
            {records.map((record) => (
              <Stat
                key={record.kind}
                label={RECORD_LABEL[record.kind]}
                value={recordValue(record, units)}
                hint={
                  <>
                    {dayOf(record.date, profile.timezone)}
                    {record.estimated ? " · estimated (Epley)" : ""}
                  </>
                }
              />
            ))}
          </dl>
          {records.some((r) => r.estimated) ? (
            <p className="text-muted-foreground text-xs">
              An estimated 1-rep max is computed from a set of several reps
              (weight × (1 + reps ÷ 30), up to 12 reps). It is a guide, not
              a lift you did.
            </p>
          ) : null}
        </section>
      ) : null}

      {exercise.archived ? null : (
        <section aria-labelledby="alternatives-heading" className="space-y-3">
          <SectionTitle id="alternatives-heading">Find an alternative</SectionTitle>
          <Alternatives exercise={exercise} all={all} />
        </section>
      )}

      {history.length > 0 ? (
        <section aria-labelledby="sessions-heading" className="space-y-3">
          <SectionTitle id="sessions-heading">Sessions</SectionTitle>
          <ul className="bg-card divide-y rounded-2xl px-0">
            {[...history].reverse().map((record) => (
              <li key={record.sessionId}>
                <Link href={`/training/history/${record.sessionId}`} className="block px-4 py-3">
                  <span className="block text-xs font-semibold">
                    {dayOf(record.date, profile.timezone)}
                  </span>
                  <span className="text-muted-foreground block text-sm tabular-nums">
                    {record.sets.map((set) => describeSet(exercise.measure, set, units)).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
