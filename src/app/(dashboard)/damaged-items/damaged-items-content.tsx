"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Plus,
  Calendar,
  Package,
  DollarSign,
  Filter,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { damagedItemSchema, type DamagedItemInput } from "@/lib/validations";
import { createDamagedItem, getDamagedItems, getDamagedItemStats } from "@/actions/damaged-items";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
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

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DamagedItem {
  id: string;
  description: string;
  quantity: number;
  purchasePrice: number;
  notes: string | null;
  date: string | Date;
  createdAt: string | Date;
  user?: { id: string; name: string; username?: string } | null;
  userId?: string;
}

interface DamagedItemStats {
  totalCount: number;
  totalQuantity: number;
  totalValue: number;
}

interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  active: boolean;
}

interface DamagedItemsContentProps {
  initialItems: DamagedItem[];
  initialStats: DamagedItemStats;
  users: User[];
}

// ---------------------------------------------------------------------------
// Stat Card
// ---------------------------------------------------------------------------

function StatCard({
  label,
  value,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconClassName: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
              iconClassName
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground truncate">
              {label}
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function DamagedItemsContent({
  initialItems,
  initialStats,
  users,
}: DamagedItemsContentProps) {
  const router = useRouter();
  const [items, setItems] = useState<DamagedItem[]>(initialItems);
  const [stats, setStats] = useState<DamagedItemStats>(initialStats);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Filters
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [userFilter, setUserFilter] = useState("all");

  // Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DamagedItemInput>({
    resolver: zodResolver(damagedItemSchema),
    defaultValues: {
      description: "",
      quantity: 1,
      purchasePrice: 0,
      notes: "",
      date: new Date().toISOString().split("T")[0],
    },
  });

  // ---- Filtered items ----
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const itemDate = new Date(item.date || item.createdAt);

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (itemDate < from) return false;
      }

      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (itemDate > to) return false;
      }

      if (userFilter !== "all") {
        if (item.userId !== userFilter && item.user?.id !== userFilter) {
          return false;
        }
      }

      return true;
    });
  }, [items, dateFrom, dateTo, userFilter]);

  const hasActiveFilters = dateFrom !== "" || dateTo !== "" || userFilter !== "all";

  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setUserFilter("all");
  };

  // ---- Open dialog ----
  const openCreate = () => {
    reset({
      description: "",
      quantity: 1,
      purchasePrice: 0,
      notes: "",
      date: new Date().toISOString().split("T")[0],
    });
    setDialogOpen(true);
  };

  // ---- Submit handler ----
  const onSubmit = async (data: DamagedItemInput) => {
    try {
      const result = await createDamagedItem(data);
      if (!result.success) {
        toast.error(result.error ?? "Erreur lors de la declaration");
        return;
      }
      toast.success("Article endommage declare avec succes");
      setDialogOpen(false);
      router.refresh();

      // Refresh local data
      const [refreshedItems, refreshedStats] = await Promise.all([
        getDamagedItems(),
        getDamagedItemStats(),
      ]);
      if (refreshedItems.success && refreshedItems.data) {
        setItems(refreshedItems.data.items);
      }
      if (refreshedStats.success && refreshedStats.data) {
        setStats(refreshedStats.data);
      }
    } catch {
      toast.error("Une erreur est survenue");
    }
  };

  // ---- Render ----
  return (
    <div className="space-y-6">
      <PageHeader
        title="Articles endommages"
        description="Suivi des articles endommages et pertes"
      >
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Declarer un article endommage
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Total articles endommages"
          value={stats.totalQuantity}
          icon={Package}
          iconClassName="bg-destructive/10 text-destructive"
        />
        <StatCard
          label="Valeur totale perdue"
          value={formatCurrency(stats.totalValue)}
          icon={DollarSign}
          iconClassName="bg-warning/10 text-warning"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
                  Date debut
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="dateFrom"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
                  Date fin
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="dateTo"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="userFilter" className="text-xs text-muted-foreground">
                  Utilisateur
                </Label>
                <select
                  id="userFilter"
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">Tous les utilisateurs</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="h-3 w-3" />
                Effacer
              </Button>
            )}
          </div>

          {hasActiveFilters && (
            <p className="mt-3 text-sm text-muted-foreground">
              {filteredItems.length} resultat{filteredItems.length !== 1 ? "s" : ""}{" "}
              trouve{filteredItems.length !== 1 ? "s" : ""}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={AlertTriangle}
              title={
                hasActiveFilters
                  ? "Aucun resultat"
                  : "Aucun article endommage"
              }
              description={
                hasActiveFilters
                  ? "Essayez de modifier vos filtres de recherche."
                  : "Aucun article endommage n'a ete declare pour le moment."
              }
            >
              {!hasActiveFilters && (
                <Button variant="outline" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Declarer un article endommage
                </Button>
              )}
            </EmptyState>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Description
                    </th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                      Quantite
                    </th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                      Prix d&apos;achat (perte)
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Utilisateur
                    </th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDateTime(item.date || item.createdAt)}
                      </td>
                      <td className="px-4 py-3 max-w-[250px] truncate">
                        {item.description}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-destructive">
                        {formatCurrency(item.purchasePrice * item.quantity)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.user?.name || "—"}
                      </td>
                      <td className="px-4 py-3 max-w-[200px] truncate text-muted-foreground">
                        {item.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Create Dialog ───────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Declarer un article endommage</DialogTitle>
            <DialogDescription>
              Remplissez les informations pour declarer un article endommage ou perdu.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Ex: Bague en or 18K endommagee..."
                {...register("description")}
              />
              {errors.description && (
                <p className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantite</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  {...register("quantity", { valueAsNumber: true })}
                />
                {errors.quantity && (
                  <p className="text-sm text-destructive">
                    {errors.quantity.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Prix d&apos;achat (unitaire)</Label>
                <Input
                  id="purchasePrice"
                  type="number"
                  step="0.01"
                  min={0}
                  {...register("purchasePrice", { valueAsNumber: true })}
                />
                {errors.purchasePrice && (
                  <p className="text-sm text-destructive">
                    {errors.purchasePrice.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date && (
                <p className="text-sm text-destructive">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optionnel)</Label>
              <Textarea
                id="notes"
                placeholder="Details supplementaires..."
                rows={3}
                {...register("notes")}
              />
              {errors.notes && (
                <p className="text-sm text-destructive">
                  {errors.notes.message}
                </p>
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
                {isSubmitting ? "Enregistrement..." : "Declarer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
