import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(app)/diary/actions", () => ({ deleteEntry: vi.fn(), updateEntryAmount: vi.fn() }));
vi.mock("@/app/(app)/diary/ai-actions", () => ({ applyCorrection: vi.fn() }));
vi.mock("@/app/(app)/recipes/actions", () => ({ toggleFavoriteAction: vi.fn() }));
vi.mock("@/app/(app)/diary/repeat-actions", () => ({ repeatEntriesAction: vi.fn() }));

const { EntryRow } = await import("@/app/(app)/diary/entry-row");
import type { DiaryEntry } from "@/lib/diary";

const estimate: DiaryEntry = {
  id: 1, meal_type_id: 3, amount: 1, unit: "serving", grams: 0, source: "manual",
  notes: "Dinner out", foodName: "Dinner out", foodBrand: null, servingLabel: null,
  foodId: null, isFavorite: false, isEstimate: true, confidence: "rough", estimationNote: null,
  kcal: 750, protein_g: 45, carbs_g: 0, fat_g: 0,
};

const chicken: DiaryEntry = {
  id: 2, meal_type_id: 1, amount: 180, unit: "g", grams: 180, source: "search",
  notes: null, foodName: "Chicken breast, grilled", foodBrand: null, servingLabel: null,
  foodId: 42, isFavorite: false, isEstimate: false, confidence: "strong", estimationNote: null,
  kcal: 193, protein_g: 41, carbs_g: 0, fat_g: 2,
};

describe("EntryRow — a Quick Add", () => {
  it("reads as the user's estimate, with no weight and no amount to change", () => {
    render(<EntryRow entry={estimate} aiEnabled mealTypes={[]} mealName="Dinner" dayLabel="Tue 17 Nov" />);
    expect(screen.getByText(/Your estimate/)).toBeInTheDocument();
    // Pips: none filled, said in words.
    expect(screen.getByRole("img", { name: "Rough data." })).toBeInTheDocument();
    expect(screen.queryByText(/0 g ·/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Dinner out, 750 kcal/ }));
    expect(screen.getByText("Dinner · Tue 17 Nov")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Amount of Dinner out" })).not.toBeInTheDocument();
    expect(screen.getByText(/To change them, remove this entry/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Star/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Dinner out" })).toBeInTheDocument();
  });
});

describe("EntryRow — the edit sheet", () => {
  it("opens on the amount, and previews the new figures in proportion", () => {
    render(<EntryRow entry={chicken} aiEnabled={false} mealTypes={[]} mealName="Breakfast" dayLabel="Tue 17 Nov" />);
    expect(screen.getByRole("img", { name: "Strong data." })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Chicken breast, grilled, 193 kcal/ }));

    const field = screen.getByRole("textbox", { name: "Amount of Chicken breast, grilled" });
    expect(field).toHaveValue("180");
    // Unchanged: nothing to save.
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    fireEvent.change(field, { target: { value: "90" } });
    expect(screen.getByRole("button", { name: "Save · 97 kcal" })).toBeEnabled();
    expect(screen.getByText(/20.5 g protein/)).toBeInTheDocument();

    // + steps by ten grams from what is typed; a comma is a decimal point.
    fireEvent.click(screen.getByRole("button", { name: "10 g more" }));
    expect(field).toHaveValue("100");
    fireEvent.change(field, { target: { value: "abc" } });
    expect(screen.getByText("Enter an amount above zero")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("asks before removing", () => {
    render(<EntryRow entry={chicken} aiEnabled={false} mealTypes={[]} mealName="Breakfast" dayLabel="Tue 17 Nov" />);
    fireEvent.click(screen.getByRole("button", { name: /Chicken breast, grilled, 193 kcal/ }));
    fireEvent.click(screen.getByRole("button", { name: "Remove Chicken breast, grilled" }));
    expect(screen.getByText("Remove Chicken breast, grilled from Breakfast · Tue 17 Nov?")).toBeInTheDocument();
  });
});
