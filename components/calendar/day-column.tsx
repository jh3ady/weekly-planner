"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import type { Day, Block, Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { snapToQuarter } from "@/lib/validation";
import { computeOverlapLayout } from "@/lib/overlap-layout";
import { TimeBlock } from "./time-block";
import { BlockCreateDialog } from "./block-create-dialog";

export const HOUR_HEIGHT = 60;
const TOTAL_HOURS = 24;

interface DayColumnProps {
  day: Day;
  blocks: Block[];
  categories: Category[];
  allBlocks: Block[];
  onMoveStart?: (blockId: string, pointerId: number, offsetY: number) => void;
  ghostBlock?: {
    startHour: number;
    endHour: number;
    color: string;
    name: string;
    overlap: boolean;
  } | null;
}

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isMobile;
}

export function DayColumn({
  day,
  blocks,
  categories,
  allBlocks,
  onMoveStart,
  ghostBlock: crossDayGhost,
}: DayColumnProps) {
  const { selectedCategoryId } = usePlanner();
  const dispatch = usePlannerDispatch();
  const columnRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  const [dragState, setDragState] = useState<{
    startHour: number;
    endHour: number;
  } | null>(null);

  // Tap/double-click-to-create dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tapHour, setTapHour] = useState<number>(8);

  const yToHour = useCallback((clientY: number): number => {
    if (!columnRef.current) return 0;
    const rect = columnRef.current.getBoundingClientRect();
    const y = clientY - rect.top;
    return y / HOUR_HEIGHT;
  }, []);

  // Desktop: pointer-down starts drag-to-create
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isMobile) return;
      if (selectedCategoryId === null) return;
      if (e.button !== 0) return;
      if ((e.target as HTMLElement) !== e.currentTarget) return;

      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      const hour = snapToQuarter(yToHour(e.clientY));
      setDragState({ startHour: hour, endHour: hour });
    },
    [isMobile, selectedCategoryId, yToHour],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isMobile) return;
      if (!dragState) return;
      e.preventDefault();

      const hour = snapToQuarter(yToHour(e.clientY));
      setDragState((prev) => (prev ? { ...prev, endHour: hour } : null));
    },
    [isMobile, dragState, yToHour],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isMobile) return;
      if (!dragState || selectedCategoryId === null) {
        setDragState(null);
        return;
      }

      const rawStart = Math.min(dragState.startHour, dragState.endHour);
      const rawEnd = Math.max(dragState.startHour, dragState.endHour);
      const endHour = rawEnd === rawStart ? rawEnd + 0.25 : rawEnd;

      dispatch({
        type: "ADD_BLOCK",
        categoryId: selectedCategoryId,
        day,
        startHour: rawStart,
        endHour,
      });

      setDragState(null);
    },
    [isMobile, dragState, selectedCategoryId, blocks, day, dispatch],
  );

  // Mobile: single tap on empty space opens create dialog
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isMobile) return;
      if ((e.target as HTMLElement) !== e.currentTarget) return;

      const hour = snapToQuarter(yToHour(e.clientY));
      setTapHour(hour);
      setDialogOpen(true);
    },
    [isMobile, yToHour],
  );

  // Desktop: double-click on empty space opens create dialog
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (isMobile) return;
      if ((e.target as HTMLElement) !== e.currentTarget) return;

      const hour = snapToQuarter(yToHour(e.clientY));
      setTapHour(hour);
      setDialogOpen(true);
    },
    [isMobile, yToHour],
  );

  // Compute ghost block visual properties for drag-to-create
  const createGhost = (() => {
    if (!dragState || selectedCategoryId === null) return null;
    const category = categories.find((c) => c.id === selectedCategoryId);
    if (!category) return null;

    const topHour = Math.min(dragState.startHour, dragState.endHour);
    const bottomHour = Math.max(dragState.startHour, dragState.endHour);
    const displayEnd = bottomHour === topHour ? bottomHour + 0.25 : bottomHour;

    return {
      top: topHour * HOUR_HEIGHT,
      height: (displayEnd - topHour) * HOUR_HEIGHT,
      color: category.color,
      name: category.name,
    };
  })();

  return (
    <>
      <div
        ref={columnRef}
        data-day={day}
        className={cn(
          "relative border-r last:border-r-0",
          !isMobile && selectedCategoryId !== null && "cursor-crosshair",
          isMobile && "cursor-pointer",
        )}
        style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      >
        {/* Hour boundary lines */}
        {Array.from({ length: TOTAL_HOURS }, (_, hour) => (
          <div
            key={hour}
            className="absolute inset-x-0 border-t border-border/40 pointer-events-none"
            style={{ top: hour * HOUR_HEIGHT }}
          />
        ))}

        {/* Blocks */}
        {(() => {
          const layout = computeOverlapLayout(blocks);
          return blocks.map((block) => {
            const cat = categories.find((c) => c.id === block.categoryId);
            if (!cat) return null;
            const layoutInfo = layout.get(block.id);

            return (
              <TimeBlock
                key={block.id}
                block={block}
                category={cat}
                hourHeight={HOUR_HEIGHT}
                columnRef={columnRef}
                allBlocks={allBlocks}
                onMoveStart={onMoveStart}
                layoutColumn={layoutInfo?.column ?? 0}
                layoutTotalColumns={layoutInfo?.totalColumns ?? 1}
              />
            );
          });
        })()}

        {/* Ghost block while drag-to-create */}
        {createGhost && (
          <div
            className={cn(
              "absolute inset-x-1 rounded-md overflow-hidden",
              "text-white text-xs font-medium leading-tight",
              "pointer-events-none",
              "border-2 border-dashed border-white/40",
              "animate-in fade-in-0 duration-100",
            )}
            style={{
              top: createGhost.top,
              height: createGhost.height,
              backgroundColor: createGhost.color,
              opacity: 0.6,
            }}
          >
            <div className="px-2 py-1 h-full flex flex-col justify-center">
              <span className="truncate block">{createGhost.name}</span>
              {createGhost.height >= 30 && (
                <span className="text-[10px] text-white/70 font-mono">
                  {(() => {
                    const s = Math.min(dragState!.startHour, dragState!.endHour);
                    const e = Math.max(dragState!.startHour, dragState!.endHour);
                    const fmt = (h: number) => {
                      const hrs = Math.floor(h);
                      const mins = Math.round((h - hrs) * 60);
                      return `${hrs}h${mins.toString().padStart(2, "0")}`;
                    };
                    return `${fmt(s)} — ${fmt(e === s ? e + 0.25 : e)}`;
                  })()}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Ghost block for cross-day move */}
        {crossDayGhost && (
          <div
            className={cn(
              "absolute inset-x-1 rounded-md overflow-hidden",
              "text-white text-xs font-medium leading-tight",
              "pointer-events-none",
              "border-2 border-dashed",
              crossDayGhost.overlap ? "border-red-400/60" : "border-white/40",
              "animate-in fade-in-0 duration-75",
            )}
            style={{
              top: crossDayGhost.startHour * HOUR_HEIGHT,
              height: (crossDayGhost.endHour - crossDayGhost.startHour) * HOUR_HEIGHT,
              backgroundColor: crossDayGhost.overlap ? "#EF4444" : crossDayGhost.color,
              opacity: crossDayGhost.overlap ? 0.5 : 0.6,
            }}
          >
            <div className="px-2 py-1 h-full flex flex-col justify-center">
              <span className="truncate block">{crossDayGhost.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* Tap (mobile) / double-click (desktop) to create dialog */}
      <BlockCreateDialog
        day={day}
        startHour={tapHour}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
