import { describe, expect, it } from "vitest";

import {
  amountStep,
  amountUnitWord,
  formatAmount,
  parseAmount,
  scaleFigure,
  stepAmount,
} from "@/lib/nutrition/amount-step";

describe("parseAmount", () => {
  it("reads a comma as the decimal point", () => {
    expect(parseAmount("152,5")).toBe(152.5);
    expect(parseAmount(" 80 ")).toBe(80);
    expect(parseAmount(".5")).toBe(0.5);
  });

  it("refuses what is not an amount above zero", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("0")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
    expect(parseAmount("12g")).toBeNull();
    expect(parseAmount("1,2,3")).toBeNull();
    expect(parseAmount("200000")).toBeNull();
  });
});

describe("stepAmount", () => {
  it("steps grams by ten and servings by a half", () => {
    expect(amountStep("g")).toBe(10);
    expect(amountStep("ml")).toBe(10);
    expect(amountStep("serving")).toBe(0.5);
    expect(stepAmount("150", 0, "g", 1)).toBe(160);
    expect(stepAmount("1", 0, "serving", -1)).toBe(0.5);
    expect(stepAmount("1,5", 0, "times", 1)).toBe(2);
  });

  it("lands on the grid first when the amount is off it", () => {
    expect(stepAmount("157", 0, "g", 1)).toBe(160);
    expect(stepAmount("157", 0, "g", -1)).toBe(150);
  });

  it("starts from the logged amount when the field is empty or unreadable", () => {
    expect(stepAmount("", 180, "g", 1)).toBe(190);
    expect(stepAmount("abc", 180, "g", -1)).toBe(170);
  });

  it("never goes below zero", () => {
    expect(stepAmount("5", 0, "g", -1)).toBe(0);
    expect(stepAmount("0.5", 0, "serving", -1)).toBe(0);
  });
});

describe("scaleFigure", () => {
  it("scales a logged figure in proportion to the amount", () => {
    expect(scaleFigure(193, 180, 90)).toBeCloseTo(96.5);
    expect(scaleFigure(750, 1, 2)).toBe(1500);
  });

  it("is zero without a base amount", () => {
    expect(scaleFigure(100, 0, 50)).toBe(0);
  });
});

describe("formatAmount and amountUnitWord", () => {
  it("writes the amount back without float noise", () => {
    expect(formatAmount(0.1 + 0.2)).toBe("0.3");
    expect(formatAmount(160)).toBe("160");
  });

  it("names the unit", () => {
    expect(amountUnitWord("g", null)).toBe("g");
    expect(amountUnitWord("serving", "1 pot")).toBe("1 pot");
    expect(amountUnitWord("serving", null, 2)).toBe("servings");
    expect(amountUnitWord("times", null, 1)).toBe("time");
  });
});
