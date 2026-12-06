import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const action = vi.fn();
vi.mock("@/app/(app)/diary/repeat-actions", () => ({
  repeatEntriesAction: (prev: unknown, form: FormData) => action(prev, form),
}));

const { LogAgainForm } = await import("@/components/repeat-forms");
import type { DiaryEntry } from "@/lib/diary";

const entry = (id: number, name: string, over: Partial<DiaryEntry> = {}): DiaryEntry => ({
  id,
  meal_type_id: 1,
  amount: 150,
  unit: "g",
  grams: 150,
  source: "manual",
  notes: null,
  foodName: name,
  foodBrand: null,
  servingLabel: null,
  foodId: id,
  isFavorite: false,
  isEstimate: false,
  confidence: "strong",
  estimationNote: null,
  kcal: 200,
  protein_g: 10,
  carbs_g: 20,
  fat_g: 5,
  ...over,
});

const meals = [{ id: 1, slug: "breakfast", name: "Breakfast", sort_order: 1 }];

beforeEach(() => {
  vi.clearAllMocks();
  action.mockResolvedValue({ ok: true, notice: "Added 2 items." });
});

describe("LogAgainForm", () => {
  it("prefills the amount and the meal, defaults to today, and sends one entry", async () => {
    action.mockResolvedValue({ ok: true, notice: "Added 1 item." });
    render(<LogAgainForm entry={entry(11, "Oats")} mealTypes={meals} defaultDate="2026-10-07" />);
    expect(screen.getByLabelText(/Amount/)).toHaveValue(150);
    expect(screen.getByLabelText("Day")).toHaveValue("2026-10-07");

    fireEvent.click(screen.getByRole("button", { name: "Log Oats again" }));
    await screen.findByText("Added 1 item.", {}, { timeout: 5000 });
    const form: FormData = action.mock.calls[0][1];
    expect(form.get("includeAll")).toBe("true");
    expect(form.get("entryId")).toBe("11");
    expect(form.get("mealTypeId")).toBe("1");
  });
});
