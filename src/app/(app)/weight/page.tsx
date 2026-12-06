import type { Metadata } from "next";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

import { deleteWeighIn } from "@/app/(app)/weight/actions";
import { WeighInButton } from "@/app/(app)/weight/weigh-in-form";
import { PageHeader, SectionTitle, Stat } from "@/components/page-header";
import { PendingButton } from "@/components/pending-button";
import { Sparkline } from "@/components/sparkline";
import { FrequencyBars } from "@/components/training/frequency-bars";
import { TrendChart } from "@/components/trend-chart";
import { addDays, formatLongDate, startOfIsoWeek, todayInTimeZone } from "@/lib/dates";
import { getExpenditure } from "@/lib/expenditure";
import { getActivePhase } from "@/lib/phase";
import { getPhaseDashboard } from "@/lib/phase-dashboard";
import { getAccountSetup } from "@/lib/profile";
import { describeEstimate } from "@/lib/tdee/adaptive";
import { weeklyFrequency } from "@/lib/training/calendar";
import { describeSet } from "@/lib/training/format";
import { liftStrength, mostLogged } from "@/lib/training/lifts";
import { getExerciseHistory, listCompletedSessions, listSessionStarts } from "@/lib/training/store";
import { formatMass, kgToDisplay, massUnitLabel, type UnitSystem } from "@/lib/units";
import { getRecentWeighIns, getWeightHistory } from "@/lib/weight";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress · CalDef" };

const WEEKS = 8;
/** How far the dotted projection reaches past today. */
const PROJECTION_DAYS = 7;

const VIEWS = [
  { id: "weight", label: "Weight" },
  { id: "strength", label: "Strength" },
  { id: "cut", label: "Cut phase" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const CARD =
  "bg-card rounded-[1.25rem] shadow-[0_1px_2px_rgb(22_18_30/0.05),0_14px_30px_-18px_rgb(31_21_48/0.28)] dark:shadow-none dark:ring-1 dark:ring-white/[0.06]";

/**
 * Where it is all going (CalDef 2.0, V3): three views behind one segmented
 * control — Weight, Strength, Cut phase — each a link, so the view is in
 * the address, survives a reload and works without JavaScript.
 *
 * Weight: the smoothed trend as one figure with its unit and weekly rate,
 * then the chart (readings, trend and a labelled projection told apart by
 * shape), the last reading, the distance to the goal from the trend, and
 * the expenditure estimate. Strength: estimated 1RM per exercise, each on
 * its own scale and never compared with another, then how often you train.
 * Cut phase: the day of the phase and its estimates, the full page a tap
 * away.
 *
 * The weight trend drives the calorie target; training does not, and no
 * figure here pretends otherwise (spec §16.7).
 */
export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { profile, goal } = await getAccountSetup();
  // The layout guarantees setup is complete before this renders.
  if (!profile) return null;

  const requested = (await searchParams).view;
  const view: View = VIEWS.some((v) => v.id === requested) ? (requested as View) : "weight";
  const units = profile.unit_system;
  const today = todayInTimeZone(profile.timezone);

  return (
    <div className="lg:max-w-3xl">
      <PageHeader title="Progress" />
      <nav aria-label="Progress view" className="bg-muted mt-4 grid grid-cols-3 gap-1 rounded-[0.875rem] p-1">
        {VIEWS.map((v) => (
          <Link
            key={v.id}
            href={v.id === "weight" ? "/weight" : `/weight?view=${v.id}`}
            aria-current={view === v.id ? "page" : undefined}
            scroll={false}
            className={cn(
              "flex min-h-10 items-center justify-center rounded-[0.625rem] text-sm font-semibold transition-colors",
              view === v.id
                ? "bg-card text-foreground shadow-[0_1px_2px_rgb(22_18_30/0.08)] dark:bg-white/10"
                : "text-muted-foreground",
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      <div className="mt-4 space-y-4">
        {view === "weight" ? (
          <WeightView units={units} today={today} timezone={profile.timezone} goalKg={goal?.final_goal_weight_kg ?? null} />
        ) : view === "strength" ? (
          <StrengthView units={units} today={today} timezone={profile.timezone} />
        ) : (
          <CutView units={units} today={today} timezone={profile.timezone} />
        )}
        <p className="text-muted-foreground px-1 text-xs">
          CalDef provides estimates for personal tracking. It is not medical or
          dietary advice.
        </p>
      </div>
    </div>
  );
}

async function WeightView({
  units,
  today,
  timezone,
  goalKg,
}: {
  units: UnitSystem;
  today: string;
  timezone: string;
  goalKg: number | null;
}) {
  const [history, recent, expenditure] = await Promise.all([
    getWeightHistory(timezone),
    getRecentWeighIns(),
    getExpenditure(today),
  ]);

  const unit = massUnitLabel(units);
  const fmt = (kg: number) => kgToDisplay(kg, units).toFixed(1);
  const rate = history.changeKgPerWeek;
  const trendKg = history.latestTrendKg;
  // The distance to the goal is read from the trend, like every decision
  // here — not from one morning's reading.
  const fromKg = trendKg ?? history.latestKg;
  const toGoKg = goalKg === null || fromKg === null ? null : fromKg - goalKg;
  const latestDate = history.entries.at(-1)?.entry_date ?? null;

  return (
    <>
      <section aria-labelledby="trend-heading" className={cn(CARD, "p-4 sm:p-5")}>
        <h2 id="trend-heading" className="eyebrow text-muted-foreground">
          Weight trend · smoothed
        </h2>
        <p className="mt-1">
          <span className="figure text-[3.375rem] font-extralight tracking-[-0.04em]">
            {trendKg === null ? "—" : fmt(trendKg)}
          </span>
          <span className="text-muted-foreground text-base"> {unit}</span>
        </p>
        <p className="mt-1 text-sm tabular-nums">
          {rate === null
            ? "A weekly rate needs a few more weigh-ins."
            : `${rate > 0 ? "+" : rate < 0 ? "−" : ""}${kgToDisplay(Math.abs(rate), units).toFixed(2)} ${unit} per week over the last 28 days`}
        </p>
        <div className="mt-4">
          <TrendChart
            points={history.trend}
            unitLabel={unit}
            toDisplay={(kg) => kgToDisplay(kg, units)}
            projection={rate === null ? null : { kgPerWeek: rate, days: PROJECTION_DAYS }}
          />
        </div>
      </section>

      <dl className={cn(CARD, "grid grid-cols-2 gap-4 p-4 sm:p-5")}>
        <div>
          <dt className="eyebrow text-muted-foreground">Last weigh-in</dt>
          <dd className="mt-1 text-[1.375rem] font-light tabular-nums">
            {history.latestKg === null ? "—" : `${fmt(history.latestKg)} ${unit}`}
          </dd>
          <dd className="text-muted-foreground text-[0.8125rem]">
            {latestDate === null ? "None yet" : latestDate === today ? "Today" : formatLongDate(latestDate)}
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-muted-foreground">To your goal</dt>
          {toGoKg === null || goalKg === null ? (
            <dd className="text-muted-foreground mt-1 text-sm">No goal set</dd>
          ) : (
            <>
              <dd className="mt-1 text-[1.375rem] font-light tabular-nums">
                {toGoKg > 0 ? `${fmt(toGoKg)} ${unit}` : "Reached"}
              </dd>
              <dd className="text-muted-foreground text-[0.8125rem]">
                Goal {formatMass(goalKg, units)}, from the trend
              </dd>
            </>
          )}
        </div>
      </dl>

      <WeighInButton
        today={today}
        unitLabel={unit}
        defaultWeight={history.latestKg === null ? null : Number(fmt(history.latestKg))}
        recordedToday={latestDate === today}
        variant="secondary"
        className="h-12 w-full rounded-2xl"
      />

      <details className={cn(CARD, "px-4")}>
        <summary className="flex min-h-14 cursor-pointer items-center gap-2 text-sm font-semibold">
          <span className="flex-1">
            {history.entries.length} weigh-in{history.entries.length === 1 ? "" : "s"} — see and remove
          </span>
          <ChevronRight className="text-muted-foreground size-4" aria-hidden />
        </summary>
        {recent.length === 0 ? (
          <p className="text-muted-foreground pb-4 text-sm">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-border divide-y border-t">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-semibold tabular-nums">{formatMass(entry.weight_kg, units)}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {formatLongDate(entry.entry_date)}
                    {entry.note ? ` · ${entry.note}` : ""}
                  </p>
                </div>
                <form action={deleteWeighIn}>
                  <input type="hidden" name="entryId" value={entry.id} />
                  <PendingButton
                    type="submit"
                    variant="ghost"
                    className="text-destructive"
                    aria-label={`Remove weigh-in for ${formatLongDate(entry.entry_date)}`}
                  >
                    Remove
                  </PendingButton>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="text-muted-foreground pb-4 text-xs">
          To correct a reading, record that day again: it replaces the old one.
        </p>
      </details>

      <section aria-labelledby="expenditure-heading" className="pt-2">
        <SectionTitle id="expenditure-heading">Expenditure</SectionTitle>
        <div className={cn(CARD, "mt-2 p-5")}>
          {expenditure ? (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-4">
                <Stat
                  label="In use"
                  value={Math.round(expenditure.tdeeKcal)}
                  unit="kcal"
                  hint={
                    expenditure.estimate.method === "adaptive"
                      ? `Adaptive · ${expenditure.estimate.confidence} confidence`
                      : "Starting estimate"
                  }
                />
                <Stat
                  label="Observed"
                  value={
                    expenditure.estimate.observedTdeeKcal === null
                      ? "—"
                      : Math.round(expenditure.estimate.observedTdeeKcal)
                  }
                  unit={expenditure.estimate.observedTdeeKcal === null ? undefined : "kcal"}
                  hint="Before smoothing"
                />
              </dl>
              <p className="text-muted-foreground text-sm">
                {describeEstimate(expenditure.estimate, expenditure.formulaTdeeKcal)}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              Add your profile and a weigh-in to see an estimate.
            </p>
          )}
        </div>
      </section>
    </>
  );
}

async function StrengthView({
  units,
  today,
  timezone,
}: {
  units: UnitSystem;
  today: string;
  timezone: string;
}) {
  const windowStart = addDays(startOfIsoWeek(today), -7 * (WEEKS - 1));
  const [starts, sessions] = await Promise.all([
    listSessionStarts(new Date(Date.parse(`${windowStart}T00:00:00Z`) - 86_400_000).toISOString()),
    listCompletedSessions(30),
  ]);
  const frequency = weeklyFrequency(
    starts.map((s) => todayInTimeZone(timezone, new Date(s.startedAt))),
    today,
    WEEKS,
  );
  // The exercises done most lately, each with its whole history.
  const usage = mostLogged(sessions, 6);
  const histories = await Promise.all(usage.map((lift) => getExerciseHistory(lift.exerciseId)));
  const lifts = usage.map((lift, i) => ({ ...lift, strength: liftStrength(lift.measure, histories[i]) }));
  const unit = massUnitLabel(units);

  return (
    <>
      {lifts.length > 0 ? (
        <>
          <p className="text-muted-foreground px-1 text-[0.8125rem]">
            Estimated 1RM per exercise, from your best set each session (Epley formula). Each line
            is on its own scale: exercises are never compared with each other.
          </p>
          <ul className={cn(CARD, "divide-border/70 divide-y px-4")}>
            {lifts.map((lift) => {
              const { e1rmKg, best, series } = lift.strength;
              const bestText = best ? describeSet(lift.measure, best, units) : null;
              return (
                <li key={lift.exerciseId}>
                  <Link
                    href={`/training/exercises/${lift.exerciseId}`}
                    className="flex min-h-16 items-center gap-3 py-2.5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{lift.name}</span>
                      <span className="text-muted-foreground block truncate text-[0.8125rem] tabular-nums">
                        {e1rmKg !== null ? (
                          <>
                            Est. 1RM{" "}
                            <b className="text-foreground font-semibold">
                              {kgToDisplay(e1rmKg, units).toFixed(1)} {unit}
                            </b>
                            {bestText ? ` · best ${bestText}` : ""}
                          </>
                        ) : bestText ? (
                          `Best ${bestText}`
                        ) : (
                          "No completed set yet"
                        )}
                      </span>
                    </span>
                    <span className="text-volt w-[4.5rem] shrink-0">
                      <Sparkline
                        values={series}
                        height={28}
                        label={`${lift.name}: the last ${series.length} sessions`}
                      />
                    </span>
                    <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className={cn(CARD, "p-5")}>
          <p className="font-semibold">No lifts yet</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Each exercise shows its estimated 1RM here once a session with it is finished.
          </p>
        </div>
      )}

      <section aria-labelledby="training-heading" className="pt-2">
        <SectionTitle
          id="training-heading"
          action={
            <Link href="/training/history" className="text-volt flex min-h-10 items-center gap-1 text-sm font-semibold">
              Calendar <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        >
          Training
        </SectionTitle>
        <div className={cn(CARD, "mt-2 p-5")}>
          <p className="eyebrow text-muted-foreground mb-3">Sessions per week · last {WEEKS} weeks</p>
          <FrequencyBars weeks={frequency} />
        </div>
      </section>
    </>
  );
}

async function CutView({
  units,
  today,
  timezone,
}: {
  units: UnitSystem;
  today: string;
  timezone: string;
}) {
  const [active, history] = await Promise.all([getActivePhase(today), getWeightHistory(timezone)]);
  if (!active) {
    return (
      <div className={cn(CARD, "p-5")}>
        <p className="eyebrow text-muted-foreground">2-Month Cut</p>
        <p className="mt-1 text-lg font-semibold">No cut phase running</p>
        <p className="text-muted-foreground mt-1 text-sm">
          A bounded eight-week phase with its own target, adjusted weekly from what you eat and
          weigh. Your everyday target takes over again when it ends.
        </p>
        <Link
          href="/phase"
          className="bg-volt text-volt-foreground mt-4 flex min-h-12 items-center justify-center rounded-2xl text-sm font-semibold"
        >
          Start a 2-Month Cut
        </Link>
      </div>
    );
  }

  const dash = await getPhaseDashboard(active, history, today);
  const fmt = (kg: number | null) => (kg === null ? "—" : formatMass(kg, units));
  const fact = (label: string, value: string, note?: string) => (
    <div>
      <dt className="eyebrow text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-[1.25rem] font-light tabular-nums">{value}</dd>
      {note ? <dd className="text-muted-foreground text-[0.8125rem]">{note}</dd> : null}
    </div>
  );

  return (
    <>
      <section className={cn(CARD, "p-5")}>
        <p className="eyebrow text-muted-foreground">{active.phase.name}</p>
        <p className="mt-1">
          <span className="figure text-[2.75rem] font-extralight tracking-[-0.03em]">
            Day {dash.dayNumber}
          </span>
          <span className="text-muted-foreground"> of {dash.totalDays}</span>
        </p>
        <div
          role="progressbar"
          aria-label="Phase completed"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(dash.fractionComplete * 100)}
          className="bg-muted mt-3 h-1.5 overflow-hidden rounded-full"
        >
          <div className="bg-volt h-full rounded-full" style={{ width: `${Math.min(100, dash.fractionComplete * 100)}%` }} />
        </div>
        <p className="text-muted-foreground mt-2 text-[0.8125rem]">
          {active.hasElapsed
            ? `Ended ${formatLongDate(active.phase.end_date)}`
            : `${dash.daysRemaining} ${dash.daysRemaining === 1 ? "day" : "days"} left · ends ${formatLongDate(active.phase.end_date)}`}
        </p>
      </section>

      <dl className={cn(CARD, "grid grid-cols-2 gap-4 p-5")}>
        {fact("Start", fmt(dash.startWeightKg))}
        {fact("Trend now", fmt(dash.currentTrendKg))}
        {fact(`Projected day ${dash.totalDays}`, fmt(dash.projectedEndWeightKg), "estimate at the current rate")}
        {fact("Stretch target", fmt(dash.stretchTargetKg), dash.stretchTargetKg === null ? undefined : "optional")}
      </dl>

      <p className="text-muted-foreground px-1 text-[0.8125rem]">
        {dash.projectionNote} Projections are estimates from the smoothed trend, never a promise;
        missing the stretch target is fine.
      </p>

      <Link href="/phase" className={cn(CARD, "flex min-h-14 items-center gap-3 px-5")}>
        <span className="flex-1 text-sm font-semibold">Checkpoints, intake and the full phase</span>
        <ChevronRight className="text-muted-foreground size-4" aria-hidden />
      </Link>
    </>
  );
}
