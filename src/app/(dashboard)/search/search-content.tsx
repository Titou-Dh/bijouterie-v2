"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Package,
  ShoppingCart,
  Users,
  ArrowRight,
  SearchX,
} from "lucide-react";
import { getProducts } from "@/actions/inventory";
import { getSales } from "@/actions/sales";
import { getUsers } from "@/actions/users";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// ─── Types ─────────────────────────────────────────

interface ProductResult {
  id: string;
  serialNumber: string;
  description: string;
  quantity: number;
  salePrice: number | null;
  purchasePrice: number;
  category: { name: string } | null;
}

interface SaleResult {
  id: string;
  totalAmount: number;
  createdAt: string | Date;
  user: { name: string | null; username: string } | null;
  items: Array<{ description: string; quantity: number }>;
}

interface UserResult {
  id: string;
  name: string | null;
  username: string;
  email: string | null;
  role: string;
  active: boolean;
}

interface SearchContentProps {
  userRole: string;
}

// ─── Component ─────────────────────────────────────

export function SearchContent({ userRole }: SearchContentProps) {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const isAdmin = userRole === "ADMIN";

  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductResult[]>([]);
  const [sales, setSales] = useState<SaleResult[]>([]);
  const [users, setUsers] = useState<UserResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const performSearch = useCallback(async () => {
    if (!query.trim()) {
      setProducts([]);
      setSales([]);
      setUsers([]);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      // Search products
      const productsResult = await getProducts({ search: query, pageSize: 10 });
      if (productsResult.success && productsResult.data) {
        setProducts(productsResult.data.products as unknown as ProductResult[]);
      }

      // Search sales (by date is not great for text search, but we can still retrieve recent ones)
      const salesResult = await getSales({ pageSize: 10 });
      if (salesResult.success && salesResult.data) {
        // Filter sales that contain items matching the query
        const filteredSales = salesResult.data.sales.filter((sale) => {
          const saleIdMatch = sale.id.toLowerCase().includes(query.toLowerCase());
          const itemMatch = sale.items.some(
            (item) =>
              item.description.toLowerCase().includes(query.toLowerCase()) ||
              item.serialNumber.toLowerCase().includes(query.toLowerCase())
          );
          const userMatch =
            sale.user?.name?.toLowerCase().includes(query.toLowerCase()) ||
            sale.user?.username?.toLowerCase().includes(query.toLowerCase());
          return saleIdMatch || itemMatch || userMatch;
        });
        setSales(filteredSales as unknown as SaleResult[]);
      }

      // Search users (admin only)
      if (isAdmin) {
        const usersResult = await getUsers();
        if (usersResult.success && usersResult.data) {
          const filteredUsers = usersResult.data.filter(
            (u) =>
              u.name?.toLowerCase().includes(query.toLowerCase()) ||
              u.username.toLowerCase().includes(query.toLowerCase()) ||
              u.email?.toLowerCase().includes(query.toLowerCase())
          );
          setUsers(filteredUsers as unknown as UserResult[]);
        }
      }
    } catch {
      // Errors are silently handled
    } finally {
      setLoading(false);
    }
  }, [query, isAdmin]);

  useEffect(() => {
    performSearch();
  }, [performSearch]);

  const totalResults = products.length + sales.length + users.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recherche"
        description={
          query
            ? `Resultats pour "${query}" - ${totalResults} resultat${totalResults !== 1 ? "s" : ""} trouve${totalResults !== 1 ? "s" : ""}`
            : "Entrez un terme de recherche dans la barre de navigation"
        }
      />

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : !query.trim() ? (
        <EmptyState
          icon={Search}
          title="Recherche globale"
          description="Utilisez la barre de recherche pour trouver des produits, ventes et utilisateurs."
        />
      ) : hasSearched && totalResults === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Aucun resultat"
          description={`Aucun resultat trouve pour "${query}". Essayez un autre terme de recherche.`}
        />
      ) : (
        <div className="space-y-6">
          {/* ── Produits ────────────────────────── */}
          {products.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-5 w-5 text-green-600" />
                  Produits
                  <span className="ml-auto text-sm font-normal text-muted-foreground">
                    {products.length} resultat{products.length !== 1 ? "s" : ""}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y">
                  {products.map((product) => (
                    <Link
                      key={product.id}
                      href={`/inventory/${product.id}`}
                      className="flex items-center justify-between gap-4 py-3 hover:bg-muted/50 rounded px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {product.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {product.serialNumber}
                          {product.category && ` - ${product.category.name}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            {formatCurrency(product.salePrice || product.purchasePrice)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Qte: {product.quantity}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Ventes ──────────────────────────── */}
          {sales.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShoppingCart className="h-5 w-5 text-amber-600" />
                  Ventes
                  <span className="ml-auto text-sm font-normal text-muted-foreground">
                    {sales.length} resultat{sales.length !== 1 ? "s" : ""}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y">
                  {sales.map((sale) => (
                    <Link
                      key={sale.id}
                      href={`/sales/${sale.id}`}
                      className="flex items-center justify-between gap-4 py-3 hover:bg-muted/50 rounded px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          Vente #{sale.id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(sale.createdAt)} - par{" "}
                          {sale.user?.name || sale.user?.username || "Inconnu"}
                          {" - "}
                          {sale.items.length} article{sale.items.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <p className="text-sm font-semibold">
                          {formatCurrency(sale.totalAmount)}
                        </p>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Utilisateurs (admin uniquement) ── */}
          {isAdmin && users.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-5 w-5 text-blue-600" />
                  Utilisateurs
                  <span className="ml-auto text-sm font-normal text-muted-foreground">
                    {users.length} resultat{users.length !== 1 ? "s" : ""}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y">
                  {users.map((u) => (
                    <Link
                      key={u.id}
                      href="/users"
                      className="flex items-center justify-between gap-4 py-3 hover:bg-muted/50 rounded px-2 -mx-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{u.name || u.username}</p>
                        <p className="text-xs text-muted-foreground">
                          {u.email} - {u.role === "ADMIN" ? "Administrateur" : "Utilisateur"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
                            u.active
                              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                          )}
                        >
                          {u.active ? "Actif" : "Inactif"}
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
