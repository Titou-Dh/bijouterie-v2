"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Tags, Plus, Edit, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { categorySchema, type CategoryInput } from "@/lib/validations";
import { createCategory, updateCategory, deleteCategory } from "@/actions/categories";
import { formatDate } from "@/lib/utils";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Category {
  id: string;
  name: string;
  description: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count: { products: number };
}

interface CategoriesContentProps {
  initialCategories: Category[];
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function CategoriesContent({ initialCategories }: CategoriesContentProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  // ---- Form ----
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
  });

  // ---- Open dialog for create / edit ----
  const openCreate = () => {
    setEditingCategory(null);
    reset({ name: "", description: "" });
    setDialogOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    reset({ name: category.name, description: category.description ?? "" });
    setDialogOpen(true);
  };

  // ---- Submit handler ----
  const onSubmit = async (data: CategoryInput) => {
    try {
      if (editingCategory) {
        const result = await updateCategory(editingCategory.id, data);
        if (!result.success) {
          toast.error(result.error ?? "Erreur lors de la mise à jour");
          return;
        }
        toast.success("Catégorie mise à jour avec succès");
      } else {
        const result = await createCategory(data);
        if (!result.success) {
          toast.error(result.error ?? "Erreur lors de la création");
          return;
        }
        toast.success("Catégorie créée avec succès");
      }
      setDialogOpen(false);
      router.refresh();
      // Optimistic: refetch handled by router.refresh, but also update local state
      const refreshed = await (await import("@/actions/categories")).getCategories();
      if (refreshed.success && refreshed.data) {
        setCategories(refreshed.data);
      }
    } catch {
      toast.error("Une erreur est survenue");
    }
  };

  // ---- Delete handler ----
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const result = await deleteCategory(deleteTarget.id);
      if (!result.success) {
        toast.error(result.error ?? "Erreur lors de la suppression");
        return;
      }
      toast.success("Catégorie supprimée avec succès");
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      router.refresh();
    } catch {
      toast.error("Une erreur est survenue");
    }
  };

  // ---- Render ----
  return (
    <div className="space-y-6">
      <PageHeader title="Catégories" description="Gérer les catégories de produits">
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Ajouter une catégorie
        </Button>
      </PageHeader>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Tags}
              title="Aucune catégorie"
              description="Commencez par créer votre première catégorie de produits."
            >
              <Button onClick={openCreate} variant="outline">
                <Plus className="h-4 w-4" />
                Ajouter une catégorie
              </Button>
            </EmptyState>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-center">Produits</TableHead>
                  <TableHead>Créée le</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate">
                      {category.description || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      {category._count.products}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(category.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(category)}
                          title="Modifier"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(category)}
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Create / Edit Dialog ───────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Modifier la catégorie" : "Nouvelle catégorie"}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? "Modifiez les informations de la catégorie."
                : "Remplissez les informations pour créer une nouvelle catégorie."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom</Label>
              <Input
                id="name"
                placeholder="Ex: Bagues, Colliers..."
                {...register("name")}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Description de la catégorie (optionnel)"
                rows={3}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? "Enregistrement..."
                  : editingCategory
                    ? "Mettre à jour"
                    : "Créer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm Dialog ──────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer la catégorie"
        description={
          deleteTarget && deleteTarget._count.products > 0
            ? `Cette catégorie contient ${deleteTarget._count.products} produit(s). Vous devez d'abord retirer ou réassigner ces produits avant de pouvoir la supprimer.`
            : `Êtes-vous sûr de vouloir supprimer la catégorie "${deleteTarget?.name}" ? Cette action est irréversible.`
        }
        confirmText="Supprimer"
        variant="danger"
      />
    </div>
  );
}
