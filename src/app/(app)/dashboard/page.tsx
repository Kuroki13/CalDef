import { ChevronRight, ListTree, Play, Plus, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { TodayEnergy, TodayProtein } from "@/app/(app)/dashboard/macro-budget";
import { WeighInButton } from "@/app/(app)/weight/weigh-in-form";
import { PageHeader, Slab } from "@/components/page-header";
import { StartWorkoutButton } from "@/components/training/start-button";
import { Button } from "@/components/ui/button";
import { formatLongDate, todayInTimeZone } from "@/lib/dates";
import { getDiaryDay } from "@/lib/diary";
import { mealForHour } from "@/lib/meal-suggestion";
import { getActivePhase, phaseCoversDate } from "@/lib/phase";
import { getPhaseDashboard } from "@/lib/phase-dashboard";
import { getAccountSetup } from "@/lib/profile";
import { getOrCreateDailyTarget } from "@/lib/targets";
import { getTrainingToday } from "@/lib/training/today";
import { dayOf, summaryLine } from "@/lib/training/view";
import { formatMass, kgToDisplay, massUnitLabel } from "@/lib/units";
import { getWeightHistory } from "@/lib/weight";

export const metadata: Metadata = { title: "Today · CalDef" };

/**
 * The screen worth opening (CalDef 2.0 V3). Top to bottom:
 *
 *   the balance card   kcal eaten and left, protein, the weight trend —
 *                      the screen's one Midnight object
 *   the workout        in progress, planned today, or nothing planned
 *   the meals          each one a full row: its calories, or "Not logged
 *                      yet" and a way to add to it. A meal not logged is
 *                      never shown as zero.
 *   three shortcuts    add food (to the meal the clock suggests), weigh in,
 *                      exercises — at thumb height
 *
 * It does not repeat the other screens: the foods of a meal, the weigh-in
 * history and the phase's roadmap live where they are worked on.
 */
export default async function DashboardPage() {
  const { profile, goal, latestWeightKg } = await getAccountSetup();
  // The layout guarantees setup is complete before this renders.
  if (!profile || !goal || latestWeightKg === null) return null;

  const units = profile.unit_system;
  const today = todayInTimeZone(profile.timezone);

  const [target, day, weight, active, training] = await Promise.all([
    getOrCreateDailyTarget(today),
    getDiaryDay(today),
    getWeightHistory(profile.timezone),
    getActivePhase(today),
    // Training is shown next to food, never mixed into it: a session does
    // not change the calorie target, and no "calories burned" figure is
    // estimated (spec §16.7).
    getTrainingToday(today, profile.timezone),
  ]);

  const phase =
    active && phaseCoversDate(active.phase, today)
      ? await getPhaseDashboard(active, weight, today)
      : null;

  const consumed = day.totals.totals;
  const goalWeightKg = goal.final_goal_weight_kg;
  const toGoKg = goalWeightKg === null ? null : latestWeightKg - goalWeightKg;
  const unit = massUnitLabel(units);

  const meals = day.mealTypes.map((meal) => {
    const entries = day.entries.filter((entry) => entry.meal_type_id === meal.id);
    return {
      meal,
      count: entries.length,
      kcal: entries.reduce((sum, entry) => sum + entry.kcal, 0),
    };
  });
  const mealsLogged = meals.filter((m) => m.count > 0).length;

  // "Add food" starts on the meal the user's own clock suggests — not the
  // first empty meal, which was breakfast at eight in the evening whenever
  // breakfast was skipped. It is named here and changeable in the tool.
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: profile.timezone })
      .formatToParts(new Date())
      .find((part) => part.type === "hour")?.value ?? 12,
  );
  const suggestedMeal = mealForHour(day.mealTypes, hour);
  const weighedToday = weight.entries.at(-1)?.entry_date === today;

  return (
    <div className="pb-4">
      <PageHeader
        eyebrow={`${formatLongDate(today)}${profile.display_name ? ` · ${profile.display_name}` : ""}`}
        title="Today"
      />

      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="space-y-3.5 lg:col-span-7">
          <Slab className="lg:mt-6">
            <h2 className="sr-only">Today&rsquo;s balance</h2>
            {target ? (
              <TodayEnergy
                consumed={consumed.kcal}
                target={target.macros.kcal}
                mealsLogged={mealsLogged}
                mealCount={day.mealTypes.length}
              />
            ) : (
              <div className="space-y-1">
                <p className="display text-3xl">No target yet</p>
                <p className="text-slab-muted text-sm">
                  Record a weigh-in and your goal to get a daily target.
                </p>
              </div>
            )}
            <div className="bg-slab-line my-4 h-px" />
            <div className="grid grid-cols-2 gap-5">
              {target ? (
                <TodayProtein consumed={consumed.protein_g} target={target.macros.protein_g} />
              ) : (
                <div />
              )}
              <Link
                href="/weight"
                aria-label="Weight trend — open Progress"
                className="-m-2 block min-w-0 rounded-xl p-2"
              >
                <p className="eyebrow">Weight trend</p>
                <p className="mt-1 whitespace-nowrap">
                  <span className="figure text-[1.375rem]">
                    {weight.latestTrendKg === null
                      ? "—"
                      : kgToDisplay(weight.latestTrendKg, units).toFixed(1)}
                  </span>
                  <span className="text-slab-muted text-[0.8125rem]"> {unit}</span>
                </p>
                <p className="text-slab-muted mt-1.5 text-[0.8125rem] leading-snug tabular-nums">
                  {weight.changeKgPerWeek === null
                    ? "Rate after more weigh-ins"
                    : `${weight.changeKgPerWeek > 0 ? "+" : weight.changeKgPerWeek < 0 ? "−" : ""}${kgToDisplay(Math.abs(weight.changeKgPerWeek), units).toFixed(2)} ${unit} per week`}
                </p>
                {toGoKg === null || toGoKg <= 0 ? null : (
                  <p className="text-slab-muted text-[0.8125rem] whitespace-nowrap tabular-nums">
                    {kgToDisplay(toGoKg, units).toFixed(1)} {unit} to goal
                  </p>
                )}
              </Link>
            </div>
          </Slab>

          <section aria-labelledby="today-training" className="bg-card rounded-[1.25rem] p-4 shadow-[0_1px_2px_rgb(22_18_30/0.05),0_14px_30px_-18px_rgb(31_21_48/0.28)] dark:shadow-none dark:ring-1 dark:ring-white/[0.06]">
            <p id="today-training" className="eyebrow text-volt">
              {training.running
                ? "Workout in progress"
                : training.planned
                  ? "Planned today"
                  : "Training"}
            </p>
            {training.running ? (
              <>
                <p className="display mt-1 text-[1.3125rem]">{training.running.name}</p>
                <Button asChild variant="volt" size="lg" className="mt-3.5 w-full rounded-2xl">
                  <Link href="/training/session">
                    <Play aria-hidden /> Resume workout
                  </Link>
                </Button>
              </>
            ) : training.planned ? (
              <>
                <p className="display mt-1 text-[1.3125rem]">{training.planned.name}</p>
                <p className="text-muted-foreground mt-0.5 text-sm">{training.planned.detail}</p>
                {/* The button's own wrapper is inline; stretched here so the
                    one action of the card is full width, as in V3. */}
                <div className="mt-3.5 [&>span]:flex">
                  <StartWorkoutButton
                    templateId={training.planned.templateId}
                    scheduleId={training.planned.id}
                    variant="volt"
                    size="lg"
                    className="w-full rounded-2xl"
                  >
                    Start {training.planned.name}
                  </StartWorkoutButton>
                </div>
              </>
            ) : (
              <div className="mt-1 flex items-center gap-3">
                <p className="min-w-0 flex-1 text-[0.9375rem]">
                  {training.last ? "Nothing planned today." : "No session logged yet."}
                </p>
                <Button asChild variant="secondary" className="rounded-full px-5">
                  <Link href="/training">Open Training</Link>
                </Button>
              </div>
            )}
            {training.last ? (
              <p className="text-muted-foreground mt-3 text-[0.8125rem]">
                Last time · {training.last.name}, {dayOf(training.last.startedAt, profile.timezone)} ·{" "}
                {summaryLine(training.last, units)}
              </p>
            ) : null}
          </section>
        </div>

        <div className="mt-5 space-y-3.5 lg:col-span-5 lg:mt-6">
          <section aria-labelledby="today-meals">
            <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
              <h2 id="today-meals" className="display text-xl">
                Meals
              </h2>
              <Link
                href="/diary"
                className="text-volt -mr-2 flex min-h-11 items-center gap-0.5 px-2 text-sm font-semibold"
              >
                Nutrition <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="bg-card divide-y overflow-hidden rounded-[1.25rem] shadow-[0_1px_2px_rgb(22_18_30/0.05),0_14px_30px_-18px_rgb(31_21_48/0.28)] dark:shadow-none dark:ring-1 dark:ring-white/[0.06]">
              {meals.map(({ meal, count, kcal }) => (
                <li key={meal.id} className="flex min-h-16 items-center gap-3 px-4 py-2.5">
                  {count > 0 ? (
                    <Link href="/diary" className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.96875rem] leading-tight font-medium">{meal.name}</span>
                        <span className="text-muted-foreground block text-[0.8125rem]">
                          {count} {count === 1 ? "food" : "foods"}
                        </span>
                      </span>
                      <span className="text-[1.0625rem] whitespace-nowrap tabular-nums">
                        {Math.round(kcal)}
                        <span className="text-muted-foreground ml-0.5 text-xs">kcal</span>
                      </span>
                    </Link>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.96875rem] leading-tight font-medium">{meal.name}</span>
                        <span className="text-muted-foreground block text-[0.8125rem]">Not logged yet</span>
                      </span>
                      <Link
                        href={`/diary?add=${meal.id}`}
                        aria-label={`Add food to ${meal.name}`}
                        className="bg-volt-soft text-volt flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold"
                      >
                        <Plus className="size-4" aria-hidden /> Add
                      </Link>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-3 gap-2">
            <Link
              href={suggestedMeal ? `/diary?add=${suggestedMeal.id}` : "/diary?add="}
              className="bg-volt text-volt-foreground flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-center text-sm font-semibold transition-transform active:scale-[0.97]"
            >
              <Plus className="size-5" aria-hidden />
              Add food
              <span className="sr-only">
                {suggestedMeal ? ` to ${suggestedMeal.name}, which you can change` : ""}
              </span>
            </Link>
            <WeighInButton
              today={today}
              unitLabel={unit}
              defaultWeight={
                weight.latestKg === null
                  ? null
                  : Number(kgToDisplay(weight.latestKg, units).toFixed(1))
              }
              recordedToday={weighedToday}
              variant="secondary"
              className="h-auto min-h-[4.5rem] w-full flex-col gap-1 rounded-2xl px-1 text-sm font-semibold whitespace-normal"
            >
              <Scale className="text-volt size-5" aria-hidden />
              {weighedToday ? "Weighed in" : "Weigh in"}
            </WeighInButton>
            <Link
              href="/training/exercises"
              className="bg-secondary text-secondary-foreground flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-center text-sm font-semibold transition-transform active:scale-[0.97]"
            >
              <ListTree className="text-volt size-5" aria-hidden />
              Exercises
            </Link>
          </div>
          {suggestedMeal ? (
            <p className="text-muted-foreground -mt-1 px-1 text-xs">
              Add food opens on {suggestedMeal.name.toLowerCase()} — you can change it.
            </p>
          ) : null}

          {/* Only while a phase is running: outside one it is noise. */}
          {phase ? (
            <Link href="/phase" className="bg-card block rounded-[1.25rem] p-4 dark:ring-1 dark:ring-white/[0.06]">
              <p className="eyebrow">
                Cut phase · day {phase.dayNumber} of {phase.totalDays}
              </p>
              <p className="mt-1 text-sm">{phase.projectionNote}</p>
              <p className="text-muted-foreground mt-2 text-sm tabular-nums">
                Trend{" "}
                {phase.currentTrendKg === null ? "—" : formatMass(phase.currentTrendKg, units)}
                {" · "}projected{" "}
                {phase.projectedEndWeightKg === null
                  ? "—"
                  : formatMass(phase.projectedEndWeightKg, units)}
              </p>
            </Link>
          ) : null}

          <p className="text-muted-foreground px-1 pt-2 text-xs">
            CalDef provides estimates for personal tracking. It is not medical or
            dietary advice.
          </p>
        </div>
      </div>
    </div>
  );
}
