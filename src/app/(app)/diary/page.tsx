import type { Metadata } from "next";
import { CalendarDays, ChefHat, ChevronRight } from "lucide-react";
import Link from "next/link";

import { EntryRow } from "@/app/(app)/diary/entry-row";
import { AddFoodButton, AddToMeal, DiaryAdd } from "@/app/(app)/diary/diary-add";
import { BackToToday, DayNav } from "@/app/(app)/diary/day-nav";
import { DayMacros, TodayEnergy } from "@/app/(app)/dashboard/macro-budget";
import { MealSuggestions, type MealSuggestion } from "@/app/(app)/diary/meal-suggestion";
import { PageHeader, Slab } from "@/components/page-header";
import { addDays, formatLongDate, isIsoDate, todayInTimeZone } from "@/lib/dates";
import { getDiaryDay } from "@/lib/diary";
import { getPersonalLibrary } from "@/lib/food/library";
import { estimatedShare } from "@/lib/nutrition/confidence";
import { hasGeminiKey } from "@/lib/env.server";
import { getAccountSetup } from "@/lib/profile";
import { getOrCreateDailyTarget } from "@/lib/targets";

export const metadata: Metadata = { title: "Nutrition · CalDef" };

/**
 * The diary: a day's meals, and adding to them.
 *
 * Composition ("Ledger", chosen against a tiles layout on 2026-11-17): one
 * band of figures — the day, what is left, the macros — and then the meals,
 * which are the page. Each meal carries its own "+", which opens the adding
 * tool on that meal and that day; the meal and the day stay visible and
 * changeable until the entry is saved, and the new row is marked where it
 * landed.
 */
export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; add?: string; saved?: string }>;
}) {
  const { profile } = await getAccountSetup();
  // The layout guarantees setup is complete before this renders.
  if (!profile) return null;

  const today = todayInTimeZone(profile.timezone);
  const query = await searchParams;
  const requested = query.date;
  // A day that has not happened cannot be logged: a food dated tomorrow
  // would count towards an intake the expenditure model then reads as
  // real. A future date in the address is read as today.
  const date =
    requested && isIsoDate(requested) && requested <= today ? requested : today;

  const [day, previousDay, target, library] = await Promise.all([
    getDiaryDay(date),
    // For "Copy from yesterday": the day before the one being viewed.
    getDiaryDay(addDays(date, -1)),
    getOrCreateDailyTarget(date),
    getPersonalLibrary(),
  ]);

  // The assistant needs both the user's switch and a configured key. Showing
  // a "Describe a meal" box that can only ever answer "not configured" is an
  // unimplemented button, which the acceptance criteria forbid — and the
  // manual search above it is the whole feature regardless.
  const aiReady = profile.ai_enabled && hasGeminiKey();

  // §11.3: say how much of the day is estimated rather than letting a
  // rough figure pass for a weighed one.
  const uncertainShare = estimatedShare(day.entries);

  const consumed = day.totals.totals;

  const entriesByMeal = new Map(
    day.mealTypes.map((meal) => [
      meal.id,
      day.entries.filter((e) => e.meal_type_id === meal.id),
    ]),
  );

  const savedId = Number(query.saved);
  const estimatedPct =
    uncertainShare !== null && uncertainShare > 0
      ? Math.max(1, Math.round(uncertainShare * 100))
      : null;

  const dayLabel = formatLongDate(date);

  const previousDate = addDays(date, -1);
  const previousWhen = previousDate === addDays(today, -1) ? "yesterday" : `on ${formatLongDate(previousDate)}`;
  const mealsLogged = day.mealTypes.filter((meal) => (entriesByMeal.get(meal.id) ?? []).length > 0).length;
  // A past day with nothing in it: unknown, not zero (V3). Today keeps its
  // balance even when empty — "1 745 kcal left" is what a morning needs.
  // Usuals first: for each meal, the saved meals set for it, then what was
  // in it the day before. Data that exists, never a guess.
  const suggestionsFor = (mealId: number, empty: boolean): MealSuggestion[] => {
    const usual: MealSuggestion[] = empty
      ? library.meals
          .filter((saved) => saved.defaultMealTypeId === mealId && saved.items.length > 0)
          .slice(0, 2)
          .map((saved) => ({
            kind: "usual",
            savedMealId: saved.id,
            name: saved.name,
            items: saved.items.map((item) => ({
              id: item.id,
              name: item.foodName,
              amount: item.amount,
              unit: item.unit,
              servingLabel: item.servingLabel,
              kcal: item.kcal,
              protein_g: item.protein_g,
            })),
          }))
      : [];
    const before = previousDay.entries.filter((e) => e.meal_type_id === mealId);
    const previous: MealSuggestion[] =
      before.length > 0
        ? [
            {
              kind: "previous",
              when: previousWhen,
              items: before.map((e) => ({
                id: e.id,
                name: e.foodName,
                amount: e.amount,
                // A Quick Add repeats as a multiple of itself.
                unit: e.isEstimate ? "times" : e.unit,
                servingLabel: e.servingLabel,
                kcal: e.kcal,
                protein_g: e.protein_g,
                confidence: e.confidence,
              })),
            },
          ]
        : [];
    return [...usual, ...previous];
  };

  const emptyPastDay = day.entries.length === 0 && date !== today;

  return (
    <DiaryAdd
      // A different day is a different context: whatever was open closes.
      key={date}
      date={date}
      today={today}
      meals={day.mealTypes}
      aiReady={aiReady}
      library={library}
      openOnArrival={query.add ?? null}
    >
    <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-0 lg:col-span-5">
        <PageHeader title="Nutrition" />
        <div className="mt-4">
          <DayNav date={date} today={today} />
          {date !== today ? (
            <div className="mt-1 flex justify-end">
              <BackToToday />
            </div>
          ) : null}
        </div>
        {emptyPastDay ? (
          <section className="bg-card mt-4 grid justify-items-center gap-2.5 rounded-[1.25rem] px-5 py-7 text-center">
            <span className="bg-volt-soft text-volt flex size-14 items-center justify-center rounded-full">
              <CalendarDays className="size-6" aria-hidden />
            </span>
            <h2 className="text-lg font-semibold">Nothing logged on {dayLabel}</h2>
            <p className="text-muted-foreground max-w-[34ch] text-sm">
              Intake for this day is unknown, not zero. Trends and targets leave days without
              entries out.
            </p>
            <AddFoodButton className="mt-1 w-full max-w-xs">Add food to {dayLabel}</AddFoodButton>
          </section>
        ) : (
          <Slab size="strip">
            <h2 className="sr-only">{dayLabel} · balance</h2>
            {target ? (
              <>
                <TodayEnergy
                  eyebrow={date === today ? "Eaten today" : `Eaten · ${dayLabel}`}
                  consumed={consumed.kcal}
                  target={target.macros.kcal}
                  mealsLogged={mealsLogged}
                  mealCount={day.mealTypes.length}
                />
                <div className="bg-slab-line my-3.5 h-px" />
                <DayMacros
                  protein={{ consumed: consumed.protein_g, target: target.macros.protein_g }}
                  carbs={{ consumed: consumed.carbs_g, target: target.macros.carbs_g }}
                  fat={{ consumed: consumed.fat_g, target: target.macros.fat_g }}
                />
                <p className="text-slab-muted mt-3.5 text-[0.8125rem]">
                  Figures cover logged meals only
                  {estimatedPct !== null ? ` · ${estimatedPct}% of the calories are estimates` : ""}.
                </p>
                {target.fellBackFromPhase ? (
                  <p className="text-slab-muted mt-2 text-xs">
                    Your cut phase has ended, so this is your everyday target
                    again. The number changed because the phase is no longer
                    setting it.
                  </p>
                ) : null}
              </>
            ) : (
              <div className="space-y-1">
                <p className="display text-3xl">No target yet</p>
                <p className="text-slab-muted text-sm">
                  Add your profile and a weigh-in to get a target.
                </p>
              </div>
            )}
          </Slab>
        )}
        {target?.detail ? (
          <p className="text-muted-foreground mt-3 hidden px-1 text-xs lg:block">
            {target.detail.explanation}
          </p>
        ) : null}
      </div>

      <div className="mt-6 space-y-6 lg:col-span-7 lg:mt-10">
        {day.mealTypes.map((meal) => {
          const entries = entriesByMeal.get(meal.id) ?? [];
          const mealKcal = entries.reduce((sum, e) => sum + e.kcal, 0);
          const suggestions = suggestionsFor(meal.id, entries.length === 0);

          return (
            <section key={meal.id} id={`meal-${meal.id}`} aria-labelledby={`meal-${meal.id}-title`} className="scroll-mt-20">
              <div className="flex min-h-11 items-center gap-3 pl-1">
                <h2 id={`meal-${meal.id}-title`} className="min-w-0 flex-1 text-[1.1875rem] font-semibold">
                  {meal.name}
                  {entries.length > 0 ? (
                    <span className="text-muted-foreground text-[0.9375rem] font-normal tabular-nums">
                      {" "}· {Math.round(mealKcal)} kcal
                    </span>
                  ) : null}
                </h2>
                <AddToMeal mealId={meal.id} mealName={meal.name} />
              </div>
              {entries.length > 0 ? (
                <ul className="bg-card divide-border/70 mt-2 divide-y overflow-hidden rounded-[1.25rem] px-4 shadow-[0_1px_2px_rgb(22_18_30/0.05)] dark:shadow-none dark:ring-1 dark:ring-white/[0.06]">
                  {entries.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      aiEnabled={aiReady}
                      mealTypes={day.mealTypes}
                      today={today}
                      mealName={meal.name}
                      dayLabel={dayLabel}
                      isNew={entry.id === savedId}
                    />
                  ))}
                </ul>
              ) : null}
              <MealSuggestions
                mealId={meal.id}
                mealName={meal.name}
                logDate={date}
                dayLabel={dayLabel}
                suggestions={suggestions}
                empty={entries.length === 0}
              />
            </section>
          );
        })}

        <Link
          href="/recipes"
          className="bg-card flex min-h-14 items-center gap-3 rounded-[1.25rem] px-5"
        >
          <ChefHat className="text-muted-foreground size-5" aria-hidden />
          <span className="flex-1 text-sm font-semibold">
            Recipes, saved meals and your foods
          </span>
          <ChevronRight className="text-muted-foreground size-4" aria-hidden />
        </Link>

        <p className="text-muted-foreground px-1 text-xs">
          {target?.detail ? <span className="lg:hidden">{target.detail.explanation} </span> : null}
          CalDef provides estimates for personal tracking. It is not medical or
          dietary advice.
        </p>
      </div>
    </div>
    </DiaryAdd>
  );
}
