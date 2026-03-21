import type { Block, Category, Day } from "./types";
import { MONTHLY_MULTIPLIER, YEARLY_MULTIPLIER } from "./types";

export interface CategoryStats {
  categoryId: string;
  name: string;
  color: string;
  weeklyHours: number;
  monthlyHours: number;
  yearlyHours: number;
  percentage: number;
}

export function computeStats(
  categories: Category[],
  blocks: Block[],
): CategoryStats[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const hoursByCat = new Map<string, number>();

  for (const block of blocks) {
    if (!categoryMap.has(block.categoryId)) continue;
    const current = hoursByCat.get(block.categoryId) ?? 0;
    hoursByCat.set(block.categoryId, current + (block.endHour - block.startHour));
  }

  const totalWeekly = Array.from(hoursByCat.values()).reduce((a, b) => a + b, 0);
  if (totalWeekly === 0) return [];

  return Array.from(hoursByCat.entries()).map(([catId, hours]) => {
    const cat = categoryMap.get(catId)!;
    return {
      categoryId: catId,
      name: cat.name,
      color: cat.color,
      weeklyHours: hours,
      monthlyHours: hours * MONTHLY_MULTIPLIER,
      yearlyHours: hours * YEARLY_MULTIPLIER,
      percentage: (hours / totalWeekly) * 100,
    };
  });
}

/**
 * Compute the actual clock hours occupied in the week by merging
 * overlapping intervals. Two blocks at the same time = 1 clock hour, not 2.
 */
export function computeOccupiedHours(blocks: Block[]): number {
  let total = 0;

  for (let d = 0; d < 7; d++) {
    const dayBlocks = blocks
      .filter((b) => b.day === (d as Day))
      .map((b) => ({ start: b.startHour, end: b.endHour }))
      .sort((a, b) => a.start - b.start);

    if (dayBlocks.length === 0) continue;

    let mergedStart = dayBlocks[0].start;
    let mergedEnd = dayBlocks[0].end;

    for (let i = 1; i < dayBlocks.length; i++) {
      if (dayBlocks[i].start < mergedEnd) {
        // Overlapping — extend
        mergedEnd = Math.max(mergedEnd, dayBlocks[i].end);
      } else {
        // Gap — flush previous
        total += mergedEnd - mergedStart;
        mergedStart = dayBlocks[i].start;
        mergedEnd = dayBlocks[i].end;
      }
    }
    total += mergedEnd - mergedStart;
  }

  return total;
}
