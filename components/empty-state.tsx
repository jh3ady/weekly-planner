"use client";

import { CalendarDays } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <CalendarDays className="size-8" />
      </div>
      <p className="max-w-xs text-lg text-muted-foreground">
        Crée ta première catégorie pour commencer à planifier ta semaine
      </p>
    </div>
  );
}
