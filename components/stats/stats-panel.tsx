"use client";

import { usePlanner } from "@/lib/store";
import { computeStats } from "@/lib/stats";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DonutChart } from "./donut-chart";

function formatHours(h: number): string {
  return h.toFixed(1) + "h";
}

export function StatsPanel() {
  const { categories, blocks } = usePlanner();
  const stats = computeStats(categories, blocks);
  const hasData = stats.length > 0;

  const totalWeekly = stats.reduce((sum, s) => sum + s.weeklyHours, 0);
  const totalMonthly = stats.reduce((sum, s) => sum + s.monthlyHours, 0);
  const totalYearly = stats.reduce((sum, s) => sum + s.yearlyHours, 0);

  return (
    <Tabs defaultValue="weekly" className="w-full">
      <TabsList>
        <TabsTrigger value="weekly">Semaine</TabsTrigger>
        <TabsTrigger value="monthly">Mois</TabsTrigger>
        <TabsTrigger value="yearly">Année</TabsTrigger>
      </TabsList>

      {/* Weekly */}
      <TabsContent value="weekly">
        {!hasData ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Aucune donnée</p>
        ) : (
          <div className="space-y-2">
            <DonutChart data={stats} scope="weekly" />
            <ul className="space-y-1">
              {stats.map((s) => (
                <li key={s.categoryId} className="flex items-center gap-2 text-sm">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatHours(s.weeklyHours)}
                  </span>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">
                    {s.percentage.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
            <p className="border-t pt-2 text-right text-sm font-medium">
              Total : {formatHours(totalWeekly)}
            </p>
          </div>
        )}
      </TabsContent>

      {/* Monthly */}
      <TabsContent value="monthly">
        {!hasData ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Aucune donnée</p>
        ) : (
          <div className="space-y-2">
            <DonutChart data={stats} scope="monthly" />
            <p className="text-xs text-muted-foreground">(x4.33 projection)</p>
            <ul className="space-y-1">
              {stats.map((s) => (
                <li key={s.categoryId} className="flex items-center gap-2 text-sm">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatHours(s.monthlyHours)}
                  </span>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">
                    {s.percentage.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
            <p className="border-t pt-2 text-right text-sm font-medium">
              Total : {formatHours(totalMonthly)}
            </p>
          </div>
        )}
      </TabsContent>

      {/* Yearly */}
      <TabsContent value="yearly">
        {!hasData ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Aucune donnée</p>
        ) : (
          <div className="space-y-2">
            <DonutChart data={stats} scope="yearly" />
            <p className="text-xs text-muted-foreground">(x52 projection)</p>
            <ul className="space-y-1">
              {stats.map((s) => (
                <li key={s.categoryId} className="flex items-center gap-2 text-sm">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatHours(s.yearlyHours)}
                  </span>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">
                    {s.percentage.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
            <p className="border-t pt-2 text-right text-sm font-medium">
              Total : {formatHours(totalYearly)}
            </p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
