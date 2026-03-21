"use client";

import { useState, useCallback } from "react";
import type { Block, Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePlanner } from "@/lib/store";
import { BlockPopover } from "./block-popover";

interface TimeBlockProps {
  block: Block;
  category: Category;
  hourHeight: number;
}

export function TimeBlock({ block, category, hourHeight }: TimeBlockProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const { categories } = usePlanner();

  const top = block.startHour * hourHeight;
  const height = (block.endHour - block.startHour) * hourHeight;

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setPopoverOpen(true);
    },
    [],
  );

  // Also stop pointer events from propagating to the drag handler
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();
    },
    [],
  );

  return (
    <BlockPopover
      block={block}
      categories={categories}
      open={popoverOpen}
      onOpenChange={setPopoverOpen}
    >
      <div
        className={cn(
          "absolute inset-x-1 rounded-md px-2 py-1 overflow-hidden",
          "text-white text-xs font-medium leading-tight",
          "pointer-events-auto cursor-pointer",
          "hover:brightness-110 transition-[filter]",
        )}
        style={{
          top,
          height,
          backgroundColor: category.color,
        }}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
      >
        <span className="truncate block">{category.name}</span>
      </div>
    </BlockPopover>
  );
}
