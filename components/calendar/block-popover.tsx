"use client";

import type { Block, Category } from "@/lib/types";
import { DAY_LABELS } from "@/lib/types";
import { usePlannerDispatch } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2Icon } from "lucide-react";

function formatHour(h: number): string {
  const hours = Math.floor(h);
  const minutes = Math.round((h - hours) * 60);
  return `${hours}h${minutes.toString().padStart(2, "0")}`;
}

interface BlockPopoverProps {
  block: Block;
  categories: Category[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function BlockPopover({
  block,
  categories,
  open,
  onOpenChange,
  children,
}: BlockPopoverProps) {
  const dispatch = usePlannerDispatch();
  const category = categories.find((c) => c.id === block.categoryId);

  return (
    <>
      {children}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {category && (
                <span
                  className="inline-block size-3 rounded-full shrink-0"
                  style={{ backgroundColor: category.color }}
                />
              )}
              {DAY_LABELS[block.day]} {formatHour(block.startHour)} — {formatHour(block.endHour)}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 pt-2">
            {/* Category selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Catégorie
              </label>
              <Select
                value={block.categoryId}
                onValueChange={(value) => {
                  dispatch({
                    type: "UPDATE_BLOCK",
                    id: block.id,
                    updates: { categoryId: value as string },
                  });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {category && (
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block size-3 rounded-full shrink-0"
                          style={{ backgroundColor: category.color }}
                        />
                        {category.name}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      <span
                        className="inline-block size-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Delete button */}
            <Button
              variant="destructive"
              size="sm"
              className="w-full"
              onClick={() => {
                dispatch({ type: "DELETE_BLOCK", id: block.id });
                onOpenChange(false);
              }}
            >
              <Trash2Icon data-icon="inline-start" />
              Supprimer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
