"use client";

import type { Day, Block, Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export const HOUR_HEIGHT = 60;
const TOTAL_HOURS = 24;

interface DayColumnProps {
  day: Day;
  blocks: Block[];
  categories: Category[];
}

export function DayColumn({ day, blocks, categories }: DayColumnProps) {
  return (
    <div
      className="relative border-r last:border-r-0"
      style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
    >
      {/* Hour boundary lines */}
      {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
        <div
          key={hour}
          className="absolute inset-x-0 border-t border-border/40"
          style={{ top: hour * HOUR_HEIGHT }}
        />
      ))}

      {/* Blocks */}
      {blocks.map((block) => {
        const category = categories.find((c) => c.id === block.categoryId);
        if (!category) return null;

        const top = block.startHour * HOUR_HEIGHT;
        const height = (block.endHour - block.startHour) * HOUR_HEIGHT;

        return (
          <div
            key={block.id}
            className={cn(
              "absolute inset-x-1 rounded-md px-2 py-1 overflow-hidden",
              "text-white text-xs font-medium leading-tight",
              "truncate"
            )}
            style={{
              top,
              height,
              backgroundColor: category.color,
            }}
          >
            <span className="truncate block">{category.name}</span>
          </div>
        );
      })}
    </div>
  );
}
