import { ArrowRight, CalendarDays, Dumbbell, ListTree, Play, Plus, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState, PageHeader, SectionTitle } from "@/components/page-header";
import { PlanRow } from "@/components/training/plan-row";
import { StartWorkoutButton } from "@/components/training/start-button";
import { WeekStrip } from "@/components/training/week-strip";
import { WorkoutRow } from "@/components/training/workout-row";
import { Button } from "@/components/ui/button";
import {
  addDays,
  formatLongDate,
  isoWeekNumber,
  startOfIsoWeek,
  todayInTimeZone,
} from "@/lib/dates";
import { getAccountSetup } from "@/lib/profile";
import { weekOf } from "@/lib/training/calendar";
import { capsuleView, toCapsuleSession } from "@/lib/training/capsule";
import { openPlans } from "@/lib/training/plans";
import {
  getActiveSession,
  listPrograms,
  listSchedule,
  listSessionStarts,
  listSessionSummaries,
  listTemplates,
} from "@/lib/training/store";
import { MUSCLE_LABEL, type WorkoutTemplate } from "@/lib/training/types";
import { dayOf, summaryLineOf } from "@/lib/training/view";

export const metadata: Metadata = { title: "Training · CalDef" };

/**
 * The training home (CalDef 2.0, V3): the workout first, then the week,
 * the shortcuts and the lists.
 *
 * The first card answers "what do I do now?" with one dominant action,
 * chosen by the state of the account:
 *
 *   a workout is running       Resume it — where it is, sets done
 *   a workout is planned today Start it — what it holds
 *   workouts exist             the list below is the choice
 *   nothing yet                Create my first workout
 *
 * Then the week, three shortcuts (Exercises, History, a free workout) and
 * the plans, workouts and recent sessions.
 */
export default async function TrainingPage() {
  const { profile } = await getAccountSetup();
  if (!profile) return null;

  const today = todayInTimeZone(profile.timezone);
  const monday = startOfIsoWeek(today);

  const [active, templates, programs, recent, plans, starts] = await Promise.all([
    getActiveSession(),
    listTemplates(),
    listPrograms(),
    listSessionSummaries(3),
    listSchedule(monday, addDays(today, 28)),
    // A day either side, because a UTC day is not the user's day.
    listSessionStarts(new Date(Date.parse(`${monday}T00:00:00Z`) - 86_400_000).toISOString()),
  ]);

  const done = starts.map((s) => ({
    id: s.id,
    name: s.name,
    templateId: s.templateId,
    scheduleId: s.scheduleId,
    startedAt: s.startedAt,
    date: todayInTimeZone(profile.timezone, new Date(s.startedAt)),
  }));
  const week = weekOf(today, today, { done, planned: plans });
  const sessionsThisWeek = week.reduce((n, day) => n + day.done.length, 0);
  // A plan carried out is no longer a plan (`lib/training/plans.ts`).
  const upcoming = openPlans(
    plans.filter((plan) => plan.date >= today),
    done,
  );

  const when = (date: string) =>
    date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : formatLongDate(date);

  const grouped: { title: string | null; items: WorkoutTemplate[] }[] = [
    ...programs.map((program) => ({
      title: program.name,
      items: templates.filter((t) => t.programId === program.id),
    })),
    { title: null, items: templates.filter((t) => t.programId === null || !programs.some((p) => p.id === t.programId)) },
  ].filter((group) => group.items.length > 0);

  const plannedToday = active ? null : (upcoming.find((plan) => plan.date === today) ?? null);
  const setsDone = active
    ? active.exercises.reduce((n, e) => n + e.sets.filter((set) => set.completedAt).length, 0)
    : 0;
  const setsTotal = active ? active.exercises.reduce((n, e) => n + e.sets.length, 0) : 0;
  const plannedThisWeek = week.reduce((n, day) => n + day.planned.length, 0);

  // Where the workout is, as the server knows it (no rest: the title does
  // not depend on the clock, so its start time stands in for "now").
  const where = active
    ? capsuleView({ session: toCapsuleSession(active), unsent: [], rest: null, now: Date.parse(active.startedAt) })
    : null;
  const plannedTemplate = plannedToday
    ? (templates.find((t) => t.id === plannedToday.templateId) ?? null)
    : null;
  const doneThisWeek = sessionsThisWeek;

  return (
    <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
      <div className="space-y-3 lg:sticky lg:top-0 lg:col-span-5">
        <PageHeader eyebrow={`Week ${isoWeekNumber(today)}`} title="Training" />

        {/* The one action of the screen, by state. */}
        <section className="bg-card rounded-3xl p-4" aria-labelledby="training-now">
          {active && where ? (
            <>
              <p className="eyebrow text-volt">Workout in progress</p>
              <h2 id="training-now" className="mt-0.5 truncate text-[1.375rem] font-semibold tracking-[-0.02em]">
                {active.name}
              </h2>
              <p className="text-muted-foreground text-sm">
                {where.mode === "all-done" ? "Every planned set is logged" : where.title} · {setsDone} of{" "}
                {setsTotal} sets
              </p>
              <Button asChild variant="volt" size="lg" className="mt-3.5 h-[3.25rem] w-full rounded-2xl text-base">
                <Link href="/training/session">
                  <Play aria-hidden /> Resume workout
                </Link>
              </Button>
            </>
          ) : plannedToday ? (
            <>
              <p className="eyebrow text-volt">Planned today</p>
              <h2 id="training-now" className="mt-0.5 truncate text-[1.375rem] font-semibold tracking-[-0.02em]">
                {plannedToday.name}
              </h2>
              {plannedTemplate ? (
                <p className="text-muted-foreground text-sm">
                  {plannedTemplate.items.length}{" "}
                  {plannedTemplate.items.length === 1 ? "exercise" : "exercises"}
                  {plannedTemplate.muscles.length > 0
                    ? ` · ${plannedTemplate.muscles.slice(0, 3).map((m) => MUSCLE_LABEL[m]).join(", ")}`
                    : ""}
                </p>
              ) : null}
              <div className="mt-3.5 [&>span]:flex">
                <StartWorkoutButton
                  templateId={plannedToday.templateId}
                  scheduleId={plannedToday.id}
                  variant="volt"
                  size="lg"
                  className="h-[3.25rem] w-full rounded-2xl text-base"
                >
                  Start {plannedToday.name}
                </StartWorkoutButton>
              </div>
            </>
          ) : templates.length === 0 ? (
            <>
              <p className="eyebrow">Get started</p>
              <h2 id="training-now" className="mt-0.5 text-[1.375rem] font-semibold tracking-[-0.02em]">
                Your first workout
              </h2>
              <p className="text-muted-foreground text-sm">
                A list of exercises with their sets, reps and rest — &ldquo;Push A&rdquo;, &ldquo;Legs&rdquo;.
              </p>
              <Button asChild variant="volt" size="lg" className="mt-3.5 h-[3.25rem] w-full rounded-2xl text-base">
                <Link href="/training/templates/new">
                  <Plus aria-hidden /> Create my first workout
                </Link>
              </Button>
            </>
          ) : (
            <>
              <p className="eyebrow">Nothing planned today</p>
              <h2 id="training-now" className="mt-0.5 text-[1.375rem] font-semibold tracking-[-0.02em]">
                Ready when you are
              </h2>
              <p className="text-muted-foreground text-sm">
                Start one of your workouts below, or a free workout and add
                exercises as you go.
              </p>
            </>
          )}
        </section>

        {doneThisWeek > 0 || plannedThisWeek > 0 ? (
          <section className="bg-card rounded-3xl px-3 pt-3.5 pb-2.5" aria-labelledby="week-heading">
            <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
              <h2 id="week-heading" className="font-semibold">This week</h2>
              <p className="text-muted-foreground text-[0.8125rem] tabular-nums">
                {doneThisWeek} done · {plannedThisWeek} planned
              </p>
            </div>
            <WeekStrip week={week} />
          </section>
        ) : null}

        {/* Shortcuts: what else is opened from here. */}
        <div className="grid grid-cols-3 gap-2">
          <Link
            href="/training/exercises"
            className="bg-card grid min-h-24 content-center justify-items-center gap-1 rounded-2xl px-1.5 py-3 text-center transition-transform active:scale-[0.97]"
          >
            <ListTree className="text-volt size-6" aria-hidden />
            <span className="text-sm font-semibold">Exercises</span>
            <span className="text-muted-foreground text-xs">library</span>
          </Link>
          <Link
            href="/training/history"
            className="bg-card grid min-h-24 content-center justify-items-center gap-1 rounded-2xl px-1.5 py-3 text-center transition-transform active:scale-[0.97]"
          >
            <CalendarDays className="text-volt size-6" aria-hidden />
            <span className="text-sm font-semibold">History</span>
            <span className="text-muted-foreground text-xs">& calendar</span>
          </Link>
          {active ? (
            <span className="bg-card text-muted-foreground grid min-h-24 content-center justify-items-center gap-1 rounded-2xl px-1.5 py-3 text-center">
              <Zap className="size-6 opacity-50" aria-hidden />
              <span className="text-sm font-semibold">Free</span>
              <span className="text-xs">one at a time</span>
            </span>
          ) : (
            <div className="[&>span]:flex [&>span]:h-full">
              <StartWorkoutButton
                sessionName="Free workout"
                variant="ghost"
                className="bg-card hover:bg-card [&_svg]:text-volt flex h-full min-h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-3 text-center whitespace-normal [&_svg:not([class*='size-'])]:size-6"
              >
                <span className="text-sm font-semibold">Free</span>
                <span className="text-muted-foreground -mt-1 text-xs font-normal">workout</span>
              </StartWorkoutButton>
            </div>
          )}
        </div>
      </div>

      <div className="mt-7 space-y-7 lg:col-span-7 lg:mt-10">
        {upcoming.length > 0 ? (
          <section aria-labelledby="planned-heading">
            <SectionTitle id="planned-heading">Planned</SectionTitle>
            <ul className="bg-card mt-2 divide-y rounded-2xl px-4">
              {upcoming.slice(0, 5).map((plan) => (
                <PlanRow
                  key={plan.id}
                  plan={plan}
                  when={when(plan.date)}
                  canStart={!active && plan.date === today}
                />
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="workouts-heading">
          <SectionTitle
            id="workouts-heading"
            action={
              templates.length > 0 ? (
                <Button asChild variant="ghost">
                  <Link href="/training/templates/new">
                    <Plus aria-hidden /> New
                  </Link>
                </Button>
              ) : null
            }
          >
            Workouts
          </SectionTitle>
          {templates.length === 0 ? (
            <div className="mt-2">
              <EmptyState icon={Dumbbell} title="No workouts yet">
                A workout is a list of exercises with their sets, reps and
                rest — &ldquo;Push A&rdquo;, &ldquo;Legs&rdquo;. Create one
                above, or tap Free and add exercises as you go.
              </EmptyState>
            </div>
          ) : (
            <div className="mt-2 space-y-4">
              {grouped.map((group) => (
                <div key={group.title ?? "none"}>
                  {group.title ? <p className="eyebrow px-1 pb-1">{group.title}</p> : null}
                  <ul className="bg-card divide-y rounded-2xl px-4">
                    {group.items.map((template) => (
                      <WorkoutRow
                        key={template.id}
                        template={template}
                        programs={programs}
                        today={today}
                        canStart={!active}
                        plannedTodayId={
                          upcoming.find((plan) => plan.date === today && plan.templateId === template.id)?.id ?? null
                        }
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="history-heading">
          <SectionTitle
            id="history-heading"
            action={
              <Button asChild variant="ghost">
                <Link href="/training/history">
                  All & calendar <ArrowRight aria-hidden />
                </Link>
              </Button>
            }
          >
            Recent sessions
          </SectionTitle>
          {recent.length === 0 ? (
            <p className="text-muted-foreground mt-2 px-1 text-sm">
              Sessions you finish appear here, with every set you did.
            </p>
          ) : (
            <ul className="bg-card mt-2 divide-y rounded-2xl px-4">
              {recent.map((session) => (
                <li key={session.id}>
                  <Link href={`/training/history/${session.id}`} className="flex min-h-16 items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{session.name}</span>
                      <span className="text-muted-foreground block truncate text-sm">
                        {dayOf(session.startedAt, profile.timezone)} ·{" "}
                        {summaryLineOf(session, profile.unit_system)}
                      </span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

      </div>
    </div>
  );
}
