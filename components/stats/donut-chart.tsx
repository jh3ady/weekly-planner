"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export interface DonutEntry {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutEntry[];
}

export function DonutChart({ data }: DonutChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={2}
          isAnimationActive={true}
          animationDuration={300}
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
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
