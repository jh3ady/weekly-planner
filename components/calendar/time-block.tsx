"use client";

import { useState, useCallback, useRef } from "react";
import type { Block, Category } from "@/lib/types";
import { MIN_BLOCK_DURATION } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { snapToQuarter, hasOverlap } from "@/lib/validation";
import { BlockPopover } from "./block-popover";

interface TimeBlockProps {
  block: Block;
  category: Category;
  hourHeight: number;
  columnRef: React.RefObject<HTMLDivElement | null>;
  allBlocks: Block[];
  onMoveStart?: (blockId: string, pointerId: number, offsetY: number) => void;
}

type ResizeEdge = "top" | "bottom";

export function TimeBlock({
  block,
  category,
  hourHeight,
  columnRef,
  allBlocks,
  onMoveStart,
}: TimeBlockProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const { categories } = usePlanner();
  const dispatch = usePlannerDispatch();

  // Resize state
  const [resizeState, setResizeState] = useState<{
    edge: ResizeEdge;
    startHour: number;
    endHour: number;
    overlap: boolean;
  } | null>(null);

  // Move state (same-day)
  const [moveState, setMoveState] = useState<{
    startHour: number;
    endHour: number;
    overlap: boolean;
  } | null>(null);

  // Track if we actually moved during pointer-down, to differentiate click vs drag
  const didDrag = useRef(false);
  const moveOrigin = useRef<{
    startHour: number;
    endHour: number;
    pointerStartY: number;
  } | null>(null);

  const yToHour = useCallback(
    (clientY: number): number => {
      if (!columnRef.current) return 0;
      const rect = columnRef.current.getBoundingClientRect();
      return (clientY - rect.top) / hourHeight;
    },
    [columnRef, hourHeight],
  );

  // --- Resize handlers ---
  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent, edge: ResizeEdge) => {
      e.stopPropagation();
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      setResizeState({
        edge,
        startHour: block.startHour,
        endHour: block.endHour,
        overlap: false,
      });
    },
    [block.startHour, block.endHour],
  );

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!resizeState) return;
      e.preventDefault();

      const hour = snapToQuarter(yToHour(e.clientY));
      let newStart = resizeState.startHour;
      let newEnd = resizeState.endHour;

      if (resizeState.edge === "bottom") {
        newEnd = Math.max(newStart + MIN_BLOCK_DURATION, hour);
      } else {
        newStart = Math.min(newEnd - MIN_BLOCK_DURATION, hour);
      }

      const wouldOverlap = hasOverlap(
        allBlocks,
        { day: block.day, startHour: newStart, endHour: newEnd },
        block.id,
      );

      setResizeState({
        ...resizeState,
        startHour: newStart,
        endHour: newEnd,
        overlap: wouldOverlap,
      });
    },
    [resizeState, yToHour, block.day, block.id, allBlocks],
  );

  const handleResizePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!resizeState) return;
      e.preventDefault();

      if (!resizeState.overlap) {
        dispatch({
          type: "UPDATE_BLOCK",
          id: block.id,
          updates: {
            startHour: resizeState.startHour,
            endHour: resizeState.endHour,
          },
        });
      }

      setResizeState(null);
      didDrag.current = true; // prevent click from opening dialog
    },
    [resizeState, block.id, dispatch],
  );

  // --- Move handlers ---
  const handleBodyPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();

      // Only primary button
      if (e.button !== 0) return;

      didDrag.current = false;
      moveOrigin.current = {
        startHour: block.startHour,
        endHour: block.endHour,
        pointerStartY: e.clientY,
      };

      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [block.startHour, block.endHour],
  );

  const handleBodyPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!moveOrigin.current) return;
      e.preventDefault();

      const deltaY = e.clientY - moveOrigin.current.pointerStartY;
      const deltaHours = deltaY / hourHeight;

      // Only start drag if we've moved more than ~4px
      if (!didDrag.current && Math.abs(deltaY) < 4) return;

      if (!didDrag.current) {
        didDrag.current = true;
        // If cross-day move is available, signal to week-grid
        if (onMoveStart) {
          const blockRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const offsetY = e.clientY - blockRect.top;
          onMoveStart(block.id, e.pointerId, offsetY);
          moveOrigin.current = null;
          return;
        }
      }

      // If onMoveStart was called, moveOrigin is null now, bail out
      if (!moveOrigin.current) return;

      const duration = moveOrigin.current.endHour - moveOrigin.current.startHour;
      let newStart = snapToQuarter(moveOrigin.current.startHour + deltaHours);
      let newEnd = newStart + duration;

      // Clamp to 0-24 range
      if (newStart < 0) {
        newStart = 0;
        newEnd = duration;
      }
      if (newEnd > 24) {
        newEnd = 24;
        newStart = 24 - duration;
      }

      const wouldOverlap = hasOverlap(
        allBlocks,
        { day: block.day, startHour: newStart, endHour: newEnd },
        block.id,
      );

      setMoveState({
        startHour: newStart,
        endHour: newEnd,
        overlap: wouldOverlap,
      });
    },
    [hourHeight, block.day, block.id, allBlocks, onMoveStart],
  );

  const handleBodyPointerUp = useCallback(
    (e: React.PointerEvent) => {
      didDrag.current = !!moveState || didDrag.current;
      moveOrigin.current = null;

      if (moveState) {
        if (!moveState.overlap) {
          dispatch({
            type: "UPDATE_BLOCK",
            id: block.id,
            updates: {
              startHour: moveState.startHour,
              endHour: moveState.endHour,
            },
          });
        }
        setMoveState(null);
      }
    },
    [moveState, block.id, dispatch],
  );

  // Open popover on click (not pointerUp) to avoid the click event closing it immediately
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (didDrag.current) {
        didDrag.current = false;
        return;
      }
      setPopoverOpen(true);
    },
    [],
  );

  // Compute displayed position
  const displayStart = resizeState
    ? resizeState.startHour
    : moveState
      ? moveState.startHour
      : block.startHour;
  const displayEnd = resizeState
    ? resizeState.endHour
    : moveState
      ? moveState.endHour
      : block.endHour;

  const isOverlapping = resizeState?.overlap || moveState?.overlap || false;
  const isDragging = !!resizeState || !!moveState;

  const top = displayStart * hourHeight;
  const height = (displayEnd - displayStart) * hourHeight;

  const formatHour = (h: number) => {
    const hours = Math.floor(h);
    const minutes = Math.round((h - hours) * 60);
    return `${hours}h${minutes.toString().padStart(2, "0")}`;
  };

  return (
    <BlockPopover
      block={block}
      categories={categories}
      open={popoverOpen}
      onOpenChange={setPopoverOpen}
    >
      <div
        className={cn(
          "absolute inset-x-1 rounded-md overflow-hidden",
          "text-white text-xs font-medium leading-tight",
          "pointer-events-auto select-none",
          isDragging ? "cursor-grabbing z-30" : "cursor-grab",
          "hover:brightness-110",
          "transition-shadow duration-150",
          isDragging && "shadow-lg shadow-black/25 ring-1 ring-white/20",
        )}
        style={{
          top,
          height,
          backgroundColor: category.color,
          opacity: isOverlapping ? 0.5 : 1,
          transform: isDragging ? "scale(1.02)" : "scale(1)",
          transition: "transform 100ms ease, opacity 100ms ease, box-shadow 150ms ease",
        }}
        onPointerDown={handleBodyPointerDown}
        onPointerMove={handleBodyPointerMove}
        onPointerUp={handleBodyPointerUp}
        onClick={handleClick}
      >
        {/* Top resize handle */}
        <div
          className="absolute inset-x-0 top-0 h-[6px] cursor-row-resize z-20 group"
          onPointerDown={(e) => handleResizePointerDown(e, "top")}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
        >
          <div className="absolute inset-x-3 top-[2px] h-[2px] rounded-full bg-white/0 hover:bg-white/40 transition-colors" />
        </div>

        {/* Red overlap overlay */}
        {isOverlapping && (
          <div className="absolute inset-0 bg-red-500/40 rounded-md pointer-events-none z-10" />
        )}

        {/* Time label during drag/resize */}
        {isDragging && (
          <div className="absolute -top-5 left-1 text-[10px] font-mono text-muted-foreground bg-background/90 px-1 rounded shadow-sm z-40 whitespace-nowrap">
            {formatHour(displayStart)} — {formatHour(displayEnd)}
          </div>
        )}

        {/* Block content */}
        <div className="px-2 py-1 h-full flex flex-col justify-center">
          <span className="truncate block">{category.name}</span>
          {height >= 40 && !isDragging && (
            <span className="text-[10px] text-white/70 truncate block">
              {formatHour(block.startHour)} — {formatHour(block.endHour)}
            </span>
          )}
        </div>

        {/* Bottom resize handle */}
        <div
          className="absolute inset-x-0 bottom-0 h-[6px] cursor-row-resize z-20"
          onPointerDown={(e) => handleResizePointerDown(e, "bottom")}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
        >
          <div className="absolute inset-x-3 bottom-[2px] h-[2px] rounded-full bg-white/0 hover:bg-white/40 transition-colors" />
        </div>
      </div>
    </BlockPopover>
  );
}
