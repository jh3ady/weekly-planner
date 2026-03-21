"use client";

import { useState } from "react";
import { COLOR_PALETTE, type Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface CategoryFormProps {
  category?: Category;
  onSubmit: (data: { name: string; color: string }) => void;
  onCancel: () => void;
}

export function CategoryForm({ category, onSubmit, onCancel }: CategoryFormProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? COLOR_PALETTE[0]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit({ name: trimmed, color });
    if (!category) {
      setName("");
      setColor(COLOR_PALETTE[0]);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        type="text"
        placeholder="Nom de la catégorie"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
        className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
      />

      <div className="grid grid-cols-5 gap-2">
        {COLOR_PALETTE.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            className={cn(
              "size-7 rounded-full transition-all",
              color === c
                ? "ring-2 ring-ring ring-offset-2 ring-offset-background scale-110"
                : "hover:scale-110"
            )}
            style={{ backgroundColor: c }}
            aria-label={c}
          />
        ))}
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" size="sm" disabled={!name.trim()}>
          {category ? "Modifier" : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}
