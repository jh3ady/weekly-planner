import { describe, it, expect } from "vitest";
import { computeStats } from "@/lib/stats";
import type { Block, Category } from "@/lib/types";

const categories: Category[] = [
  { id: "c1", name: "Deep Work", color: "#3B82F6" },
  { id: "c2", name: "Admin", color: "#EF4444" },
];

const blocks: Block[] = [
  { id: "b1", categoryId: "c1", day: 0, startHour: 9, endHour: 12 },   // 3h
  { id: "b2", categoryId: "c1", day: 1, startHour: 9, endHour: 12 },   // 3h
  { id: "b3", categoryId: "c2", day: 0, startHour: 14, endHour: 15.5 }, // 1.5h
];

describe("computeStats", () => {
  const stats = computeStats(categories, blocks);

  it("computes weekly hours per category", () => {
    expect(stats.find((s) => s.categoryId === "c1")?.weeklyHours).toBe(6);
    expect(stats.find((s) => s.categoryId === "c2")?.weeklyHours).toBe(1.5);
  });

  it("computes monthly hours (x4.33)", () => {
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.monthlyHours).toBeCloseTo(6 * (52 / 12), 1);
  });

  it("computes yearly hours (x52)", () => {
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.yearlyHours).toBe(6 * 52);
  });

  it("computes percentage of total weekly hours", () => {
    const total = 7.5;
    const c1 = stats.find((s) => s.categoryId === "c1")!;
    expect(c1.percentage).toBeCloseTo((6 / total) * 100, 1);
  });

  it("returns empty array when no blocks", () => {
    expect(computeStats(categories, [])).toEqual([]);
  });

  it("ignores blocks with unknown categoryId", () => {
    const orphan: Block[] = [{ id: "x", categoryId: "unknown", day: 0, startHour: 9, endHour: 10 }];
    expect(computeStats(categories, orphan)).toEqual([]);
  });
});
