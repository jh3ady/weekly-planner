"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { CategoryStats } from "@/lib/stats";

type TimeScope = "weekly" | "monthly" | "yearly";

interface DonutChartProps {
  data: CategoryStats[];
  scope: TimeScope;
}

const DATA_KEY_MAP: Record<TimeScope, keyof CategoryStats> = {
  weekly: "weeklyHours",
  monthly: "monthlyHours",
  yearly: "yearlyHours",
};

export function DonutChart({ data, scope }: DonutChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey={DATA_KEY_MAP[scope]}
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={2}
          isAnimationActive={true}
          animationDuration={300}
        >
          {data.map((entry) => (
            <Cell key={entry.categoryId} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) =>
            typeof value === "number" ? `${value.toFixed(1)}h` : String(value)
          }
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
