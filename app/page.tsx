"use client";

import { useState, useRef, useCallback } from "react";
import { usePlanner } from "@/lib/store";
import { EmptyState } from "@/components/empty-state";
import { CategoryList } from "@/components/sidebar/category-list";
import { WeekGrid } from "@/components/calendar/week-grid";
import { StatsPanel } from "@/components/stats/stats-panel";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MenuIcon, ChevronUpIcon, ChevronDownIcon, GripHorizontalIcon } from "lucide-react";

const MIN_STATS_HEIGHT = 60;
const MAX_STATS_HEIGHT = 500;
const DEFAULT_STATS_HEIGHT = 220;

export default function Home() {
  const { categories } = usePlanner();
  const isEmpty = categories.length === 0;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(true);
  const [statsHeight, setStatsHeight] = useState(DEFAULT_STATS_HEIGHT);
  const resizeRef = useRef<{ startY: number; startHeight: number } | null>(null);

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      resizeRef.current = { startY: e.clientY, startHeight: statsHeight };
    },
    [statsHeight],
  );

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!resizeRef.current) return;
      e.preventDefault();
      const delta = resizeRef.current.startY - e.clientY; // dragging up = larger
      const newHeight = Math.max(
        MIN_STATS_HEIGHT,
        Math.min(MAX_STATS_HEIGHT, resizeRef.current.startHeight + delta),
      );
      setStatsHeight(newHeight);
    },
    [],
  );

  const handleResizePointerUp = useCallback(() => {
    resizeRef.current = null;
  }, []);

  const sidebarContent = (
    <>
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        Catégories
      </p>
      <CategoryList />
    </>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="border-b px-4 py-4 flex items-center gap-3">
        {/* Mobile menu trigger — hidden on desktop */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="lg:hidden"
                aria-label="Ouvrir le menu"
              />
            }
          >
            <MenuIcon className="size-4" />
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>Catégories</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-4">
              <CategoryList />
            </div>
          </SheetContent>
        </Sheet>

        <h1 className="text-xl font-bold tracking-tight">Weekly Planner</h1>
      </header>

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Desktop sidebar — hidden on mobile */}
        <aside className="hidden lg:block w-64 border-r p-4 shrink-0">
          {sidebarContent}
        </aside>

        {/* Calendar */}
        <main className="flex-1 overflow-hidden p-4">
          {isEmpty ? <EmptyState /> : <WeekGrid />}
        </main>
      </div>

      {/* Stats */}
      <footer className="border-t border-border shadow-[0_-1px_6px_0_hsl(var(--border)/0.4)] flex flex-col shrink-0">
        {/* Resize handle + toggle */}
        <div className="flex items-center">
          {statsOpen && (
            <div
              className="flex-1 flex justify-center cursor-row-resize py-1 group touch-none"
              onPointerDown={handleResizePointerDown}
              onPointerMove={handleResizePointerMove}
              onPointerUp={handleResizePointerUp}
            >
              <GripHorizontalIcon className="size-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
            </div>
          )}
          <button
            onClick={() => setStatsOpen((o) => !o)}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            Statistiques
            {statsOpen ? <ChevronDownIcon className="size-3.5" /> : <ChevronUpIcon className="size-3.5" />}
          </button>
        </div>

        {statsOpen && (
          <div
            className="overflow-y-auto px-4 pb-4"
            style={{ height: statsHeight }}
          >
            <StatsPanel />
          </div>
        )}
      </footer>
    </div>
  );
}
