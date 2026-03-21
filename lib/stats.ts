import type { Block, Category } from "./types";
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
