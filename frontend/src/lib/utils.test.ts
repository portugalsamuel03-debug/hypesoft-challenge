import { describe, expect, it } from "vitest";

import { cn, formatCurrency, formatDate } from "./utils";

describe("cn", () => {
  it("merges class names and resolves Tailwind conflicts", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("ignores falsy values", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
});

describe("formatCurrency", () => {
  it("formats a number as BRL currency", () => {
    expect(formatCurrency(1234.5)).toBe("R$ 1.234,50");
  });

  it("formats zero correctly", () => {
    expect(formatCurrency(0)).toBe("R$ 0,00");
  });
});

describe("formatDate", () => {
  it("formats an ISO date string in pt-BR short format", () => {
    expect(formatDate("2026-01-15T10:00:00.000Z")).toMatch(/15\/01\/2026|14\/01\/2026/);
  });
});
