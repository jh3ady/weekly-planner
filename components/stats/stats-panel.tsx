"use client";

import { usePlanner } from "@/lib/store";
import { computeStats, computeOccupiedHours } from "@/lib/stats";
import { MONTHLY_MULTIPLIER, YEARLY_MULTIPLIER } from "@/lib/types";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DonutChart, type DonutEntry } from "./donut-chart";

function formatHours(h: number): string {
  return h.toFixed(1) + "h";
}

const HOURS_PER_WEEK = 168; // 24 × 7
const UNALLOCATED_COLOR = "#E5E7EB";

type Scope = "weekly" | "monthly" | "yearly";

const MULTIPLIERS: Record<Scope, number> = {
  weekly: 1,
  monthly: MONTHLY_MULTIPLIER,
  yearly: YEARLY_MULTIPLIER,
};

const SCOPE_LABELS: Record<Scope, string | null> = {
  weekly: null,
  monthly: "(x4.33 projection)",
  yearly: "(x52 projection)",
};

export function StatsPanel() {
  const { categories, blocks } = usePlanner();
  const stats = computeStats(categories, blocks);
  const hasData = stats.length > 0;

  const totalWeekly = stats.reduce((sum, s) => sum + s.weeklyHours, 0);
  const occupiedWeekly = computeOccupiedHours(blocks);
  const unallocatedWeekly = HOURS_PER_WEEK - occupiedWeekly;

  function renderScope(scope: Scope) {
    if (!hasData) {
      return (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Aucune donnée
        </p>
      );
    }

    const multiplier = MULTIPLIERS[scope];
    const label = SCOPE_LABELS[scope];

    // Donut uses clock hours (occupied + unallocated = 168h)
    const donutData: DonutEntry[] = stats.map((s) => ({
      name: s.name,
      value: s.weeklyHours * multiplier,
      color: s.color,
    }));

    if (unallocatedWeekly > 0) {
      donutData.push({
        name: "Non alloué",
        value: unallocatedWeekly * multiplier,
        color: UNALLOCATED_COLOR,
      });
    }

    return (
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="shrink-0 lg:w-[220px]">
          <DonutChart data={donutData} />
          {label && (
            <p className="text-center text-xs text-muted-foreground">{label}</p>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
        <ul className="space-y-1">
          {stats.map((s) => (
            <li
              key={s.categoryId}
              className="flex items-center gap-2 text-sm"
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span className="flex-1 truncate">{s.name}</span>
              <span className="tabular-nums text-muted-foreground">
                {formatHours(s.weeklyHours * multiplier)}
              </span>
              <span className="w-10 text-right tabular-nums text-muted-foreground">
                {totalWeekly > 0 ? ((s.weeklyHours / totalWeekly) * 100).toFixed(0) : 0}%
              </span>
            </li>
          ))}
          {unallocatedWeekly > 0 && (
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: UNALLOCATED_COLOR }}
              />
              <span className="flex-1 truncate">Non alloué</span>
              <span className="tabular-nums">
                {formatHours(unallocatedWeekly * multiplier)}
              </span>
              <span className="w-10 text-right tabular-nums">
                {((unallocatedWeekly / HOURS_PER_WEEK) * 100).toFixed(0)}%
              </span>
            </li>
          )}
        </ul>
        <div className="border-t pt-2 text-sm text-muted-foreground space-y-0.5">
          <div className="flex justify-between">
            <span>Occupé</span>
            <span className="tabular-nums">{formatHours(occupiedWeekly * multiplier)} / {formatHours(HOURS_PER_WEEK * multiplier)}</span>
          </div>
          <div className="flex justify-between">
            <span>Libre</span>
            <span className="tabular-nums">{formatHours(unallocatedWeekly * multiplier)}</span>
          </div>
          {totalWeekly !== occupiedWeekly && (
            <div className="flex justify-between text-xs">
              <span>Effort cumulé (chevauchements inclus)</span>
              <span className="tabular-nums">{formatHours(totalWeekly * multiplier)}</span>
            </div>
          )}
        </div>
        </div>
      </div>
    );
  }

  return (
    <Tabs defaultValue="weekly" className="w-full">
      <TabsList>
        <TabsTrigger value="weekly">Semaine</TabsTrigger>
        <TabsTrigger value="monthly">Mois</TabsTrigger>
        <TabsTrigger value="yearly">Année</TabsTrigger>
      </TabsList>

      <TabsContent value="weekly">{renderScope("weekly")}</TabsContent>
      <TabsContent value="monthly">{renderScope("monthly")}</TabsContent>
      <TabsContent value="yearly">{renderScope("yearly")}</TabsContent>
    </Tabs>
  );
}
