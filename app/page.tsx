"use client";

import { useState } from "react";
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
import { MenuIcon } from "lucide-react";

export default function Home() {
  const { categories } = usePlanner();
  const isEmpty = categories.length === 0;
  const [sheetOpen, setSheetOpen] = useState(false);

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

        {/* Stats — right panel on desktop, bottom on mobile */}
        <aside className="shrink-0 border-t lg:border-t-0 lg:border-l border-border p-4 lg:w-72 lg:overflow-y-auto">
          <StatsPanel />
        </aside>
      </div>
    </div>
  );
}
