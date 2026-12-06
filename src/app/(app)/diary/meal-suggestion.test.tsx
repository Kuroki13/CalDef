import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(app)/diary/repeat-actions", () => ({ repeatEntriesAction: vi.fn() }));
vi.mock("@/app/(app)/recipes/actions", () => ({ logSavedMealAction: vi.fn(async () => ({ ok: true, notice: "Added 3 items to your diary." })) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

const { MealSuggestions } = await import("@/app/(app)/diary/meal-suggestion");
import type { MealSuggestion } from "@/app/(app)/diary/meal-suggestion";

const usual: MealSuggestion = {
  kind: "usual",
  savedMealId: 7,
  name: "Chicken & rice bowl",
  items: [
    { id: 11, name: "Chicken breast", amount: 150, unit: "g", servingLabel: null, kcal: 165, protein_g: 35 },
    { id: 12, name: "Basmati rice", amount: 200, unit: "g", servingLabel: null, kcal: 260, protein_g: 5 },
    { id: 13, name: "Olive oil", amount: 10, unit: "g", servingLabel: null, kcal: 90, protein_g: 0 },
  ],
};

const previous: MealSuggestion = {
  kind: "previous",
  when: "yesterday",
  items: [{ id: 99, name: "Skyr", amount: 1, unit: "serving", servingLabel: "1 pot", kcal: 90, protein_g: 15, confidence: "exact" }],
};

const props = { mealId: 3, mealName: "Dinner", logDate: "2026-11-17", dayLabel: "Tue 17 Nov" };

describe("MealSuggestions — an empty meal", () => {
  it("says it is not logged yet and offers the usual and the day before", () => {
    render(<MealSuggestions {...props} suggestions={[usual, previous]} empty />);
    expect(screen.getByText("Not logged yet")).toBeInTheDocument();
    expect(screen.getByText("Usual: Chicken & rice bowl")).toBeInTheDocument();
    expect(screen.getByText("3 foods · 515 kcal")).toBeInTheDocument();
    expect(screen.getByText("Same as yesterday")).toBeInTheDocument();
  });

  it("shows only the words when there is nothing to suggest", () => {
    render(<MealSuggestions {...props} suggestions={[]} empty />);
    expect(screen.getByText("Not logged yet")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("MealSuggestions — the confirmation sheet", () => {
  it("lists the foods with amounts, a total, and writes nothing until asked", () => {
    render(<MealSuggestions {...props} suggestions={[usual]} empty />);
    fireEvent.click(screen.getByRole("button", { name: "Add this meal: Your usual: Chicken & rice bowl" }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("Dinner · Tue 17 Nov")).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: "Add this meal · 515 kcal" })).toBeEnabled();

    // Less rice: the total follows in proportion.
    fireEvent.change(within(sheet).getByRole("textbox", { name: "Amount of Basmati rice" }), {
      target: { value: "100" },
    });
    expect(within(sheet).getByRole("button", { name: "Add this meal · 385 kcal" })).toBeInTheDocument();

    // Zero leaves a food out, said in words; the button says how many go in.
    fireEvent.change(within(sheet).getByRole("textbox", { name: "Amount of Olive oil" }), {
      target: { value: "0" },
    });
    expect(within(sheet).getByText("Left out")).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: "Add 2 foods · 295 kcal" })).toBeInTheDocument();
  });

  it("sends each row paired by position, with the saved meal and the operation key", () => {
    render(<MealSuggestions {...props} suggestions={[usual]} empty />);
    fireEvent.click(screen.getByRole("button", { name: /Add this meal: Your usual/ }));
    const sheet = screen.getByRole("dialog");
    fireEvent.change(within(sheet).getByRole("textbox", { name: "Amount of Olive oil" }), {
      target: { value: "0" },
    });
    const form = sheet.querySelector("form") as HTMLFormElement;
    const data = new FormData(form);
    expect(data.get("savedMealId")).toBe("7");
    expect(data.get("mealTypeId")).toBe("3");
    expect(data.get("logDate")).toBe("2026-11-17");
    expect(data.get("clientToken")).toMatch(/^[0-9a-f-]{36}$/);
    expect(data.getAll("itemId")).toEqual(["11", "12", "13"]);
    expect(data.getAll("amount")).toEqual(["150", "200", "10"]);
    expect(data.getAll("include")).toEqual(["11", "12"]);
  });

  it("repeats the day before through entry ids, a serving stepping by a half", () => {
    render(<MealSuggestions {...props} suggestions={[previous]} empty />);
    fireEvent.click(screen.getByRole("button", { name: "Add this meal: Dinner, same as yesterday" }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("Dinner, same as yesterday")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "0.5 more" }));
    expect(within(sheet).getByRole("button", { name: "Add this meal · 135 kcal" })).toBeInTheDocument();
    const data = new FormData(sheet.querySelector("form") as HTMLFormElement);
    expect(data.getAll("entryId")).toEqual(["99"]);
    expect(data.getAll("amount")).toEqual(["1.5"]);
    expect(data.get("savedMealId")).toBeNull();
  });
});

describe("MealSuggestions — a meal with entries", () => {
  it("offers the day before as one quiet line, and no usual", () => {
    render(<MealSuggestions {...props} suggestions={[previous]} empty={false} />);
    expect(screen.queryByText("Not logged yet")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Same as yesterday? 1 food, 90 kcal" })).toBeInTheDocument();
  });
});

describe("MealSuggestions — after adding", () => {
  it("closes, and does not slide onto another suggestion as the meal fills", async () => {
    const { rerender } = render(<MealSuggestions {...props} suggestions={[usual, previous]} empty />);
    fireEvent.click(screen.getByRole("button", { name: /Add this meal: Your usual/ }));
    const sheet = screen.getByRole("dialog");
    await act(async () => {
      fireEvent.submit(sheet.querySelector("form") as HTMLFormElement);
    });
    // The diary refreshes: the meal has entries, only "the day before" is left.
    rerender(<MealSuggestions {...props} suggestions={[previous]} empty={false} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByText("Dinner, same as yesterday")).not.toBeInTheDocument();
  });
});
