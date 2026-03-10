"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Search,
  ArrowLeft,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, formatWeight, formatDate } from "@/lib/utils";
import { unarchiveProduct } from "@/actions/inventory";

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

interface ArchiveListProps {
  products: Product[];
}

export function ArchiveList({ products }: ArchiveListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    if (search === "") return products;

    return products.filter(
      (product) =>
        product.serialNumber.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handleRestore = async () => {
    if (!selectedProduct) return;
    try {
      const result = await unarchiveProduct(selectedProduct.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Produit restaure avec succes");
        startTransition(() => router.refresh());
      }
    } catch {
      toast.error("Erreur lors de la restauration");
    }
  };

  return (
    <div>
      <PageHeader
        title="Produits archives"
        description="Consultez et restaurez les produits archives"
      >
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour a l&apos;inventaire
        </Link>
      </PageHeader>

      {/* Search */}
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
          {search && (
            <button
              onClick={() => {
                setSearch("");
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-accent transition-colors"
            >
              <X className="h-3 w-3" />
              Effacer
            </button>
          )}
        </div>
        {search && (
          <p className="mt-3 text-sm text-muted-foreground">
            {filteredProducts.length} resultat{filteredProducts.length !== 1 ? "s" : ""} trouve{filteredProducts.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Table */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            icon={Archive}
            title={search ? "Aucun resultat" : "Aucun produit archive"}
            description={
              search
                ? "Essayez de modifier votre recherche"
                : "Les produits archives apparaitront ici"
            }
          />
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
                    Prix Achat
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Date d&apos;archivage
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
                    className="border-b last:border-0 hover:bg-muted/30 transition-colors"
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
                      {formatCurrency(product.purchasePrice)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {product.archivedAt
                        ? formatDate(product.archivedAt)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => {
                            setSelectedProduct(product);
                            setRestoreDialogOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
                          title="Restaurer"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          Restaurer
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

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={restoreDialogOpen}
        onClose={() => {
          setRestoreDialogOpen(false);
          setSelectedProduct(null);
        }}
        onConfirm={handleRestore}
        title="Restaurer le produit"
        description={`Etes-vous sur de vouloir restaurer "${selectedProduct?.description}" (${selectedProduct?.serialNumber}) dans l'inventaire actif ?`}
        confirmText="Restaurer"
      />
    </div>
  );
}
