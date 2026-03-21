"use client";

import { usePlanner } from "@/lib/store";
import { EmptyState } from "@/components/empty-state";
import { CategoryList } from "@/components/sidebar/category-list";
import { WeekGrid } from "@/components/calendar/week-grid";
import { StatsPanel } from "@/components/stats/stats-panel";

export default function Home() {
  const { categories, blocks } = usePlanner();
  const isEmpty = categories.length === 0;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="border-b px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight">Weekly Planner</h1>
      </header>

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b p-4 lg:w-64 lg:border-b-0 lg:border-r">
          <p className="mb-2 text-sm font-medium text-muted-foreground">Catégories</p>
          <CategoryList />
        </aside>

        {/* Calendar */}
        <main className="flex-1 overflow-hidden p-4">
          {isEmpty ? <EmptyState /> : <WeekGrid />}
        </main>
      </div>

      {/* Stats */}
      <footer className="border-t border-border shadow-[0_-1px_6px_0_hsl(var(--border)/0.4)] p-4">
        <StatsPanel />
      </footer>
    </div>
  );
}
