"use client";

/**
 * Browsing the library: the same search and filters as the picker, but a
 * tap opens the exercise instead of ticking it.
 *
 * CalDef 2.0 (V3): your lifts as cards first, then the catalogue as a fast
 * list. Each row has a quiet monogram where a drawing will one day go —
 * never a broken image — and says why it is there: the alias a search
 * found it by, or that it works the filtered muscle only secondarily.
 */

import { ChevronRight, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { CreateExerciseForm } from "@/components/training/exercise-picker";
import { Button } from "@/components/ui/button";
import { matchedAlias, searchExercises } from "@/lib/training/search";
import {
  EQUIPMENT,
  EQUIPMENT_LABEL,
  MUSCLE_GROUPS,
  MUSCLE_LABEL,
  type Equipment,
  type Exercise,
  type MuscleGroup,
} from "@/lib/training/types";
import { cn } from "@/lib/utils";

const PAGE = 40;

/** One of the user's most logged exercises, with their best set of it. */
export type YourLift = { exerciseId: number; name: string; best: string | null };

/** "Barbell Bench Press" → "BB": a plate where a drawing will go. */
function monogram(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, " ").split(" ").filter(Boolean);
  // Words, not figures: "3/4 Sit-Up" is "SU", not "34".
  const lettered = words.filter((word) => /^\p{L}/u.test(word));
  const use = lettered.length > 0 ? lettered : words;
  return ((use[0]?.[0] ?? "?") + (use[1]?.[0] ?? "")).toUpperCase();
}

function Monogram({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-muted text-muted-foreground flex shrink-0 items-center justify-center rounded-xl font-semibold tracking-wide",
        className,
      )}
    >
      {monogram(name)}
    </span>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
        pressed ? "bg-volt text-volt-foreground" : "bg-card text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function ExerciseLibrary({
  exercises,
  lifts = [],
}: {
  exercises: Exercise[];
  lifts?: YourLift[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<MuscleGroup | "">("");
  const [equipment, setEquipment] = useState<Equipment | "">("");
  const [creating, setCreating] = useState(false);
  // A thousand rows is a list nobody scrolls: show a screenful, and more
  // on request. Changing the search starts again from the top.
  const [shown, setShown] = useState(PAGE);
  const filterKey = `${query}|${muscle}|${equipment}`;
  const [lastKey, setLastKey] = useState(filterKey);
  if (filterKey !== lastKey) {
    setLastKey(filterKey);
    setShown(PAGE);
  }

  const results = useMemo(
    () =>
      searchExercises(exercises, {
        query,
        muscleGroup: muscle || null,
        equipment: equipment || null,
      }),
    [exercises, query, muscle, equipment],
  );

  // Counts per primary muscle and per equipment, for the chips.
  const counts = useMemo(() => {
    const muscles = new Map<string, number>();
    const kit = new Map<string, number>();
    for (const exercise of exercises) {
      muscles.set(exercise.muscleGroup, (muscles.get(exercise.muscleGroup) ?? 0) + 1);
      kit.set(exercise.equipment, (kit.get(exercise.equipment) ?? 0) + 1);
    }
    return { muscles, kit };
  }, [exercises]);

  const filtered = query.trim() !== "" || muscle !== "" || equipment !== "";
  const secondary = muscle ? results.filter((e) => e.muscleGroup !== muscle).length : 0;
  const where = [muscle ? MUSCLE_LABEL[muscle] : null, equipment ? EQUIPMENT_LABEL[equipment] : null]
    .filter(Boolean)
    .join(" · ");
  const heading = query.trim()
    ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${query.trim()}”${where ? ` in ${where}` : ""}`
    : where
      ? `${where} · ${results.length} ${results.length === 1 ? "exercise" : "exercises"}`
      : `All exercises · ${exercises.length}`;

  return (
    <div className="space-y-4">
      <label className="bg-card focus-within:ring-volt text-muted-foreground flex min-h-12 items-center gap-2 rounded-[0.875rem] px-3 focus-within:ring-2">
        <Search aria-hidden className="size-[1.125rem] shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search — e.g. developpe couche"
          aria-label="Search exercises"
          autoComplete="off"
          className="text-foreground h-11 min-w-0 flex-1 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-full"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </label>

      <div className="space-y-2">
        <div role="group" aria-label="Muscle" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          <Chip pressed={muscle === ""} onClick={() => setMuscle("")}>
            All muscles
          </Chip>
          {MUSCLE_GROUPS.filter((group) => counts.muscles.has(group)).map((group) => (
            <Chip key={group} pressed={muscle === group} onClick={() => setMuscle(muscle === group ? "" : group)}>
              {MUSCLE_LABEL[group]}
              <span className="tabular-nums opacity-70">{counts.muscles.get(group)}</span>
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Equipment" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          <Chip pressed={equipment === ""} onClick={() => setEquipment("")}>
            Any equipment
          </Chip>
          {EQUIPMENT.filter((item) => counts.kit.has(item)).map((item) => (
            <Chip key={item} pressed={equipment === item} onClick={() => setEquipment(equipment === item ? "" : item)}>
              {EQUIPMENT_LABEL[item]}
              <span className="tabular-nums opacity-70">{counts.kit.get(item)}</span>
            </Chip>
          ))}
        </div>
      </div>

      {!filtered && lifts.length > 0 ? (
        <section aria-labelledby="your-lifts" className="space-y-2 pt-1">
          <div className="flex items-baseline justify-between px-1">
            <h2 id="your-lifts" className="text-lg font-semibold">Your lifts</h2>
            <span className="text-muted-foreground text-[0.8125rem]">most logged lately</span>
          </div>
          <ul className="grid grid-cols-3 gap-2">
            {lifts.map((lift) => (
              <li key={lift.exerciseId}>
                <Link
                  href={`/training/exercises/${lift.exerciseId}`}
                  className="bg-card grid h-full content-start gap-1.5 rounded-2xl p-2 pb-3 transition-transform active:scale-[0.97]"
                >
                  <Monogram name={lift.name} className="h-20 w-full rounded-[0.875rem] text-xl" />
                  <span className="line-clamp-2 px-1 text-sm leading-tight font-semibold">{lift.name}</span>
                  <span className="text-muted-foreground px-1 text-xs tabular-nums">
                    {lift.best ? `best ${lift.best}` : "no sets yet"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="px-1 pt-1" aria-live="polite">
        <h2 className="text-[1.0625rem] font-semibold">{heading}</h2>
        {secondary > 0 && !query.trim() ? (
          <p className="text-muted-foreground text-[0.8125rem]">
            then {secondary} that also work {MUSCLE_LABEL[muscle as MuscleGroup].toLowerCase()}
          </p>
        ) : null}
      </div>

      {results.length === 0 ? (
        <div className="bg-card grid justify-items-center gap-2.5 rounded-2xl px-5 py-8 text-center">
          <span className="bg-volt-soft text-volt flex size-14 items-center justify-center rounded-full">
            <Search className="size-6" aria-hidden />
          </span>
          <h3 className="text-lg font-semibold">
            {query.trim() ? `No exercise matches “${query.trim()}”` : "No exercise matches these filters"}
            {query.trim() && where ? ` in ${where}` : ""}
          </h3>
          <p className="text-muted-foreground max-w-[32ch] text-sm">
            Search looks at names and English or French aliases, accents ignored.
          </p>
          <div className="grid w-full max-w-xs gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              className="rounded-full"
              onClick={() => {
                setQuery("");
                setMuscle("");
                setEquipment("");
              }}
            >
              Clear search
            </Button>
            <Button type="button" variant="ghost" className="text-volt rounded-full" onClick={() => setCreating(true)}>
              <Plus aria-hidden /> Create a custom exercise
            </Button>
          </div>
        </div>
      ) : (
        <ul className="bg-card divide-border/70 divide-y rounded-2xl">
          {results.slice(0, shown).map((exercise) => {
            const alias = matchedAlias(exercise, query);
            const alsoWorks = muscle !== "" && exercise.muscleGroup !== muscle;
            return (
              <li key={exercise.id}>
                <Link
                  href={`/training/exercises/${exercise.id}`}
                  className="flex min-h-16 items-center gap-3 px-3 py-2"
                >
                  <Monogram name={exercise.name} className="size-[2.875rem] text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{exercise.name}</span>
                    <span className="text-muted-foreground block truncate text-[0.8125rem]">
                      {MUSCLE_LABEL[exercise.muscleGroup]} · {EQUIPMENT_LABEL[exercise.equipment]}
                      {alsoWorks ? " · secondary" : ""}
                      {exercise.custom ? " · yours" : ""}
                      {alias ? (
                        <>
                          {" · "}
                          <span className="text-volt">“{alias}”</span>
                        </>
                      ) : null}
                    </span>
                  </span>
                  <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {results.length > shown ? (
        <Button
          type="button"
          variant="secondary"
          className="w-full rounded-full"
          onClick={() => setShown((n) => n + PAGE)}
        >
          Show {Math.min(PAGE, results.length - shown)} more · {results.length - shown} left
        </Button>
      ) : null}

      {creating ? (
        <CreateExerciseForm
          initialName={query}
          initialMuscle={muscle || null}
          initialEquipment={equipment || null}
          onCancel={() => setCreating(false)}
          onCreated={(exercise) => {
            setCreating(false);
            router.push(`/training/exercises/${exercise.id}`);
            router.refresh();
          }}
        />
      ) : results.length > 0 ? (
        <Button type="button" variant="outline" size="lg" className="w-full rounded-2xl" onClick={() => setCreating(true)}>
          <Plus aria-hidden /> Create an exercise
        </Button>
      ) : null}
    </div>
  );
}
