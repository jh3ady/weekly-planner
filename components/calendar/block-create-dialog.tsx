"use client";

import { useState, useMemo } from "react";
import type { Day } from "@/lib/types";
import { DAY_LABELS } from "@/lib/types";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { validateBlock, hasOverlap, snapToQuarter } from "@/lib/validation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface BlockCreateDialogProps {
  day: Day;
  startHour?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Generate all 15-min increments from 0h00 to 23h45
const TIME_OPTIONS: { value: number; label: string }[] = Array.from(
  { length: 24 * 4 },
  (_, i) => {
    const hour = Math.floor(i / 4);
    const min = (i % 4) * 15;
    const label = `${hour}h${min.toString().padStart(2, "0")}`;
    return { value: i * 0.25, label };
  }
);

function hourToLabel(hour: number): string {
  const totalQuarters = Math.round(hour * 4);
  const h = Math.floor(totalQuarters / 4);
  const m = (totalQuarters % 4) * 15;
  return `${h}h${m.toString().padStart(2, "0")}`;
}

export function BlockCreateDialog({
  day,
  startHour,
  open,
  onOpenChange,
}: BlockCreateDialogProps) {
  const { categories, blocks, selectedCategoryId } = usePlanner();
  const dispatch = usePlannerDispatch();

  const defaultStart = startHour !== undefined ? snapToQuarter(startHour) : 8;
  const defaultEnd = Math.min(defaultStart + 1, 24);

  const [start, setStart] = useState<number>(defaultStart);
  const [end, setEnd] = useState<number>(defaultEnd);
  const [categoryId, setCategoryId] = useState<string>(
    selectedCategoryId ?? categories[0]?.id ?? ""
  );
  const [error, setError] = useState<string | null>(null);

  const endOptions = useMemo(
    () => TIME_OPTIONS.filter((opt) => opt.value > start),
    [start]
  );

  function handleStartChange(val: number) {
    setStart(val);
    if (end <= val) {
      setEnd(Math.min(val + 0.25, 24));
    }
    setError(null);
  }

  function handleSubmit() {
    const range = { day, startHour: start, endHour: end };

    if (!validateBlock(range)) {
      setError("Plage horaire invalide.");
      return;
    }

    if (hasOverlap(blocks, range)) {
      setError("Ce créneau chevauche un bloc existant.");
      return;
    }

    if (!categoryId) {
      setError("Sélectionnez une catégorie.");
      return;
    }

    dispatch({
      type: "ADD_BLOCK",
      categoryId,
      day,
      startHour: start,
      endHour: end,
    });

    onOpenChange(false);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setError(null);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Ajouter un bloc — {DAY_LABELS[day]}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3 py-2">
          {/* Start time */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Début
            </label>
            <Select
              value={start}
              onValueChange={(val) => handleStartChange(val as number)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{hourToLabel(start)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TIME_OPTIONS.filter((opt) => opt.value < 24).map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* End time */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Fin
            </label>
            <Select
              value={end}
              onValueChange={(val) => setEnd(val as number)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{hourToLabel(end)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {endOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">
              Catégorie
            </label>
            <Select
              value={categoryId}
              onValueChange={(val) => setCategoryId(val as string)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {categories.find((c) => c.id === categoryId)?.name ??
                    "Choisir…"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span
                      className="inline-block size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && (
            <p className="text-xs text-destructive">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button size="sm" onClick={handleSubmit}>
            Ajouter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
