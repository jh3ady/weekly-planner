import { describe, it, expect } from "vitest";
import { snapToQuarter, validateBlock, hasOverlap, clampBlock } from "@/lib/validation";
import type { Block } from "@/lib/types";

describe("snapToQuarter", () => {
  it("snaps 9.1 to 9.0", () => {
    expect(snapToQuarter(9.1)).toBe(9.0);
  });
  it("snaps 9.13 to 9.25", () => {
    expect(snapToQuarter(9.13)).toBe(9.25);
  });
  it("snaps 9.3 to 9.25", () => {
    expect(snapToQuarter(9.3)).toBe(9.25);
  });
  it("snaps 9.5 to 9.5", () => {
    expect(snapToQuarter(9.5)).toBe(9.5);
  });
  it("snaps 9.87 to 9.75", () => {
    expect(snapToQuarter(9.87)).toBe(9.75);
  });
  it("clamps below 0 to 0", () => {
    expect(snapToQuarter(-1)).toBe(0);
  });
  it("clamps above 24 to 24", () => {
    expect(snapToQuarter(25)).toBe(24);
  });
});

describe("validateBlock", () => {
  it("accepts a valid block", () => {
    expect(validateBlock({ startHour: 9, endHour: 12, day: 0 })).toBe(true);
  });
  it("rejects startHour >= endHour", () => {
    expect(validateBlock({ startHour: 12, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects equal start and end", () => {
    expect(validateBlock({ startHour: 9, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects duration less than 15min", () => {
    expect(validateBlock({ startHour: 9, endHour: 9.1, day: 0 })).toBe(false);
  });
  it("rejects startHour < 0", () => {
    expect(validateBlock({ startHour: -1, endHour: 9, day: 0 })).toBe(false);
  });
  it("rejects endHour > 24", () => {
    expect(validateBlock({ startHour: 9, endHour: 25, day: 0 })).toBe(false);
  });
});

describe("hasOverlap", () => {
  const existing: Block[] = [
    { id: "1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },
    { id: "2", categoryId: "c1", day: 0, startHour: 14, endHour: 16 },
  ];

  it("returns false when no overlap", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 12, endHour: 14 })).toBe(false);
  });
  it("returns true when overlapping start", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 11, endHour: 13 })).toBe(true);
  });
  it("returns true when contained inside", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 10, endHour: 11 })).toBe(true);
  });
  it("returns false on different day", () => {
    expect(hasOverlap(existing, { day: 1, startHour: 9, endHour: 12 })).toBe(false);
  });
  it("allows adjacent blocks (end = start of next)", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 12, endHour: 14 })).toBe(false);
  });
  it("excludes a specific block id from overlap check", () => {
    expect(hasOverlap(existing, { day: 0, startHour: 9, endHour: 12 }, "1")).toBe(false);
  });
});

describe("clampBlock", () => {
  const existing: Block[] = [
    { id: "1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },
    { id: "2", categoryId: "c1", day: 0, startHour: 14, endHour: 16 },
  ];

  it("returns block unchanged when no overlap", () => {
    const result = clampBlock(existing, { day: 0, startHour: 12, endHour: 14 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("truncates end when overlapping next block", () => {
    const result = clampBlock(existing, { day: 0, startHour: 12, endHour: 15 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("truncates start when overlapping previous block", () => {
    const result = clampBlock(existing, { day: 0, startHour: 11, endHour: 14 });
    expect(result).toEqual({ day: 0, startHour: 12, endHour: 14 });
  });

  it("returns null when remaining space < 15min", () => {
    const result = clampBlock(existing, { day: 0, startHour: 11.75, endHour: 14.25 });
    expect(result).toBeNull();
  });
});
