"use client";

import { useState } from "react";
import { usePlanner, usePlannerDispatch } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { CategoryForm } from "./category-form";
import { Pencil, Plus } from "lucide-react";
import type { Category } from "@/lib/types";

export function CategoryList() {
  const { categories, blocks, selectedCategoryId } = usePlanner();
  const dispatch = usePlannerDispatch();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  function handleAdd(data: { name: string; color: string }) {
    dispatch({ type: "ADD_CATEGORY", ...data });
    setFormOpen(false);
  }

  function handleUpdate(data: { name: string; color: string }) {
    if (!editingCategory) return;
    dispatch({ type: "UPDATE_CATEGORY", id: editingCategory.id, ...data });
    setEditingCategory(null);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    dispatch({ type: "DELETE_CATEGORY", id: deleteTarget.id });
    setDeleteTarget(null);
    setEditingCategory(null);
  }

  function openEdit(category: Category) {
    setEditingCategory(category);
  }

  const deleteBlockCount = deleteTarget
    ? blocks.filter((b) => b.categoryId === deleteTarget.id).length
    : 0;

  return (
    <div className="flex flex-col gap-2">
      {/* Category rows */}
      {categories.map((cat) => (
        <div
          key={cat.id}
          onClick={() => dispatch({ type: "SELECT_CATEGORY", id: cat.id })}
          className={cn(
            "group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors duration-150",
            selectedCategoryId === cat.id
              ? "bg-accent ring-1 ring-ring/20"
              : "hover:bg-muted"
          )}
        >
          <span
            className="size-3 shrink-0 rounded-full"
            style={{ backgroundColor: cat.color }}
          />
          <span className="flex-1 truncate">{cat.name}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(cat);
            }}
          >
            <Pencil className="size-3" />
          </Button>
        </div>
      ))}

      {/* Add button */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "justify-start gap-2 text-muted-foreground",
          categories.length === 0 && "animate-pulse"
        )}
        onClick={() => setFormOpen(true)}
      >
        <Plus className="size-4" />
        Ajouter une catégorie
      </Button>

      {/* Create dialog */}
      <Dialog open={formOpen} onOpenChange={(open) => setFormOpen(open)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Nouvelle catégorie</DialogTitle>
          </DialogHeader>
          <CategoryForm
            onSubmit={handleAdd}
            onCancel={() => setFormOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog
        open={!!editingCategory}
        onOpenChange={(open) => {
          if (!open) setEditingCategory(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Modifier la catégorie</DialogTitle>
          </DialogHeader>
          {editingCategory && (
            <CategoryForm
              category={editingCategory}
              onSubmit={handleUpdate}
              onCancel={() => setEditingCategory(null)}
            />
          )}
          <div className="border-t pt-3">
            <Button
              variant="destructive"
              size="sm"
              className="w-full"
              onClick={() => setDeleteTarget(editingCategory)}
            >
              Supprimer cette catégorie
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Supprimer la catégorie « {deleteTarget?.name} » ?
              {deleteBlockCount > 0 && (
                <>
                  {" "}
                  {deleteBlockCount} bloc{deleteBlockCount > 1 ? "s" : ""}{" "}
                  associé{deleteBlockCount > 1 ? "s" : ""}{" "}
                  {deleteBlockCount > 1 ? "seront" : "sera"} également supprimé
                  {deleteBlockCount > 1 ? "s" : ""}.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              Annuler
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
