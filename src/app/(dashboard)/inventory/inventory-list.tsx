"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Plus,
  Search,
  Edit,
  Trash2,
  Archive,
  Filter,
  Download,
  Eye,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, formatWeight } from "@/lib/utils";
import { deleteProduct, archiveProduct } from "@/actions/inventory";

const ITEMS_PER_PAGE = 15;

interface Product {
  id: string;
  serialNumber: string;
  description: string;
  quantity: number;
  purchasePrice: number;
  salePrice: number | null;
  weight: number;
  karat: string;
  imageUrl: string | null;
  lowStockThreshold: number;
  archived: boolean;
  archivedAt: Date | null;
  categoryId: string;
  category?: { id: string; name: string };
  createdAt: Date;
  updatedAt: Date;
}

interface Category {
  id: string;
  name: string;
}

interface InventoryListProps {
  products: Product[];
  categories: Category[];
}

export function InventoryList({ products, categories }: InventoryListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [karatFilter, setKaratFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        search === "" ||
        product.serialNumber.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" || product.categoryId === categoryFilter;

      const matchesKarat =
        karatFilter === "all" || product.karat === karatFilter;

      return matchesSearch && matchesCategory && matchesKarat;
    });
  }, [products, search, categoryFilter, karatFilter]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const getStatusBadge = (product: Product) => {
    if (product.quantity === 0) {
      return <Badge variant="destructive">Rupture</Badge>;
    }
    if (product.quantity <= product.lowStockThreshold) {
      return <Badge variant="warning">Stock bas</Badge>;
    }
    return <Badge variant="success">En stock</Badge>;
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    try {
      const result = await deleteProduct(selectedProduct.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Produit supprime avec succes");
        startTransition(() => router.refresh());
      }
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleArchive = async () => {
    if (!selectedProduct) return;
    try {
      const result = await archiveProduct(selectedProduct.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Produit archive avec succes");
        startTransition(() => router.refresh());
      }
    } catch {
      toast.error("Erreur lors de l'archivage");
    }
  };

  const exportCSV = () => {
    const headers = [
      "N. Serie",
      "Description",
      "Categorie",
      "Carat",
      "Poids",
      "Quantite",
      "Prix Achat",
      "Prix Vente",
      "Statut",
    ];

    const rows = filteredProducts.map((p) => [
      p.serialNumber,
      p.description,
      p.category?.name || "",
      p.karat,
      p.weight.toString(),
      p.quantity.toString(),
      p.purchasePrice.toString(),
      p.salePrice?.toString() || "",
      p.quantity === 0
        ? "Rupture"
        : p.quantity <= p.lowStockThreshold
        ? "Stock bas"
        : "En stock",
    ]);

    const csvContent = [
      headers.join(";"),
      ...rows.map((row) => row.join(";")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `inventaire_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV termine");
  };

  const hasActiveFilters =
    search !== "" || categoryFilter !== "all" || karatFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setKaratFilter("all");
    setCurrentPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Inventaire"
        description="Gerez votre stock de bijoux"
      >
        <Link
          href="/inventory/archive"
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <Archive className="h-4 w-4" />
          Archives
        </Link>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <Download className="h-4 w-4" />
          Exporter
        </button>
        <Link
          href="/inventory/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Ajouter un produit
        </Link>
      </PageHeader>

      {/* Filters */}
      <div className="rounded-xl border bg-card p-4 mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher par numero de serie ou description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Toutes les categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={karatFilter}
              onChange={(e) => {
                setKaratFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Tous les carats</option>
              <option value="K9">9 carats</option>
              <option value="K18">18 carats</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-accent transition-colors"
              >
                <X className="h-3 w-3" />
                Effacer
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <p className="mt-3 text-sm text-muted-foreground">
            {filteredProducts.length} resultat{filteredProducts.length !== 1 ? "s" : ""} trouve{filteredProducts.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Table */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            icon={Package}
            title={hasActiveFilters ? "Aucun resultat" : "Aucun produit"}
            description={
              hasActiveFilters
                ? "Essayez de modifier vos filtres de recherche"
                : "Commencez par ajouter votre premier produit"
            }
          >
            {!hasActiveFilters && (
              <Link
                href="/inventory/new"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Ajouter un produit
              </Link>
            )}
          </EmptyState>
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    N. Serie
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Description
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Categorie
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Carat
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Poids
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Qte
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Prix Achat
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Prix Vente
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Statut
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product) => (
                  <tr
                    key={product.id}
                    className={cn(
                      "border-b last:border-0 hover:bg-muted/30 transition-colors",
                      product.quantity > 0 &&
                        product.quantity <= product.lowStockThreshold &&
                        "bg-yellow-50/50 dark:bg-yellow-950/10"
                    )}
                  >
                    <td className="px-4 py-3 font-mono text-xs">
                      {product.serialNumber}
                    </td>
                    <td className="px-4 py-3 max-w-[200px] truncate">
                      {product.description}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {product.category?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{product.karat}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatWeight(product.weight)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={cn(
                          product.quantity === 0 && "text-destructive font-medium",
                          product.quantity > 0 &&
                            product.quantity <= product.lowStockThreshold &&
                            "text-yellow-600 dark:text-yellow-500 font-medium"
                        )}
                      >
                        {product.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(product.purchasePrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {product.salePrice
                        ? formatCurrency(product.salePrice)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(product)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/inventory/${product.id}`}
                          className="rounded-lg p-2 hover:bg-accent transition-colors"
                          title="Voir"
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        </Link>
                        <Link
                          href={`/inventory/${product.id}/edit`}
                          className="rounded-lg p-2 hover:bg-accent transition-colors"
                          title="Modifier"
                        >
                          <Edit className="h-4 w-4 text-muted-foreground" />
                        </Link>
                        <button
                          onClick={() => {
                            setSelectedProduct(product);
                            setArchiveDialogOpen(true);
                          }}
                          className="rounded-lg p-2 hover:bg-accent transition-colors"
                          title="Archiver"
                        >
                          <Archive className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedProduct(product);
                            setDeleteDialogOpen(true);
                          }}
                          className="rounded-lg p-2 hover:bg-accent transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Page {currentPage} sur {totalPages} ({filteredProducts.length}{" "}
                produit{filteredProducts.length !== 1 ? "s" : ""})
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-lg p-2 hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={cn(
                        "h-8 w-8 rounded-lg text-sm transition-colors",
                        currentPage === pageNum
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-accent"
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-lg p-2 hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Low stock warning */}
      {products.some(
        (p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold
      ) && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-yellow-200 dark:border-yellow-900 bg-yellow-50 dark:bg-yellow-950/20 p-4">
          <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400">
              Alerte stock bas
            </p>
            <p className="text-sm text-yellow-700 dark:text-yellow-500 mt-1">
              {
                products.filter(
                  (p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold
                ).length
              }{" "}
              produit(s) en stock bas necessitent votre attention.
            </p>
          </div>
        </div>
      )}

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setSelectedProduct(null);
        }}
        onConfirm={handleDelete}
        title="Supprimer le produit"
        description={`Etes-vous sur de vouloir supprimer "${selectedProduct?.description}" (${selectedProduct?.serialNumber}) ? Cette action est irreversible.`}
        confirmText="Supprimer"
        variant="danger"
      />

      <ConfirmDialog
        open={archiveDialogOpen}
        onClose={() => {
          setArchiveDialogOpen(false);
          setSelectedProduct(null);
        }}
        onConfirm={handleArchive}
        title="Archiver le produit"
        description={`Etes-vous sur de vouloir archiver "${selectedProduct?.description}" (${selectedProduct?.serialNumber}) ? Vous pourrez le restaurer plus tard.`}
        confirmText="Archiver"
      />
    </div>
  );
}
