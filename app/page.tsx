"use client";

import { useState, useRef, useCallback } from "react";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { downloadJSON, importFromJSON } from "@/lib/storage";
import { exportToPDF } from "@/lib/export-pdf";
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
import { MenuIcon, ChevronUpIcon, ChevronDownIcon, GripHorizontalIcon, DownloadIcon, UploadIcon, FileDownIcon, LoaderIcon } from "lucide-react";

const MIN_STATS_HEIGHT = 60;
const MAX_STATS_HEIGHT = 500;
const DEFAULT_STATS_HEIGHT = 220;

export default function Home() {
  const { categories, blocks } = usePlanner();
  const dispatch = usePlannerDispatch();
  const isEmpty = categories.length === 0;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const handleExport = useCallback(() => {
    downloadJSON({ categories, blocks });
  }, [categories, blocks]);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = importFromJSON(reader.result as string);
        if (result) {
          dispatch({ type: "HYDRATE", categories: result.categories, blocks: result.blocks });
        } else {
          alert("Fichier invalide");
        }
      };
      reader.readAsText(file);
      e.target.value = ""; // reset pour permettre de reimporter le même fichier
    },
    [dispatch],
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(true);
  const [statsHeight, setStatsHeight] = useState(DEFAULT_STATS_HEIGHT);

  const handlePDFExport = useCallback(async () => {
    if (!calendarRef.current || pdfLoading) return;
    setPdfLoading(true);
    try {
      // If stats are collapsed, temporarily expand them for capture
      const wasCollapsed = !statsOpen;
      if (wasCollapsed) {
        setStatsOpen(true);
        // Wait for the DOM to update after expanding
        await new Promise((r) => setTimeout(r, 300));
      }
      await exportToPDF(calendarRef.current, statsRef.current);
      if (wasCollapsed) {
        setStatsOpen(false);
      }
    } finally {
      setPdfLoading(false);
    }
  }, [pdfLoading, statsOpen]);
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

        <h1 className="text-xl font-bold tracking-tight flex-1">Weekly Planner</h1>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleImport}
            aria-label="Importer"
            title="Importer un planning"
          >
            <UploadIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleExport}
            aria-label="Exporter"
            title="Exporter le planning"
          >
            <DownloadIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handlePDFExport}
            disabled={pdfLoading}
            aria-label="Exporter en PDF"
            title="Exporter en PDF"
          >
            {pdfLoading ? (
              <LoaderIcon className="size-4 animate-spin" />
            ) : (
              <FileDownIcon className="size-4" />
            )}
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleFileChange}
        />
      </header>

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Desktop sidebar — hidden on mobile */}
        <aside className="hidden lg:block w-64 border-r p-4 shrink-0">
          {sidebarContent}
        </aside>

        {/* Calendar */}
        <main ref={calendarRef} className="flex-1 overflow-hidden p-4">
          {isEmpty ? <EmptyState /> : <WeekGrid />}
        </main>
      </div>

      {/* Stats */}
      <footer className="border-t border-border shadow-[0_-1px_6px_0_hsl(var(--border)/0.4)] flex flex-col shrink-0">
        {/* Resize handle — only when open */}
        {statsOpen && (
          <div
            className="flex justify-center cursor-row-resize py-0.5 group touch-none"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handleResizePointerUp}
          >
            <GripHorizontalIcon className="size-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
          </div>
        )}

        {/* Toggle button — always same position */}
        <button
          onClick={() => setStatsOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Statistiques
          {statsOpen ? <ChevronDownIcon className="size-3.5" /> : <ChevronUpIcon className="size-3.5" />}
        </button>

        {statsOpen && (
          <div
            ref={statsRef}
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
