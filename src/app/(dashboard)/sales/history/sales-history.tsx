"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  FileText,
  Eye,
  Download,
  ShoppingBag,
  Plus,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSales } from "@/actions/sales";
import { formatCurrency, formatDateTime, formatWeight, cn } from "@/lib/utils";
import { generateSaleReceipt } from "@/lib/pdf";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SaleItem {
  id: string;
  serialNumber: string;
  description: string;
  karat: string;
  weight: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  categoryName: string;
}

interface Sale {
  id: string;
  createdAt: string | Date;
  totalAmount: number;
  user: { id: string; name: string | null; username: string };
  items: SaleItem[];
}

interface SalesData {
  sales: Sale[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface SalesHistoryProps {
  initialData: {
    success: boolean;
    data?: SalesData;
    error?: string;
  };
  currentUserRole: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getFirstDayOfMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function getToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SalesHistory({ initialData, currentUserRole }: SalesHistoryProps) {
  const isAdmin = currentUserRole === "ADMIN";

  // ---- Data state ----
  const [salesData, setSalesData] = useState<SalesData | null>(
    initialData.success && initialData.data ? initialData.data : null
  );
  const [isLoading, setIsLoading] = useState(false);

  // ---- Filter state ----
  const [dateFrom, setDateFrom] = useState(getFirstDayOfMonth());
  const [dateTo, setDateTo] = useState(getToday());
  const [filterKarat, setFilterKarat] = useState<string>("");
  const [filterUserId, setFilterUserId] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  // ---- Expandable rows ----
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // ---- Pagination ----
  const currentPage = salesData?.page ?? 1;
  const totalPages = salesData?.totalPages ?? 1;

  // ---- Fetch sales ----
  const fetchSales = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      try {
        const filters: Record<string, unknown> = { page, pageSize: 20 };
        if (dateFrom) filters.dateFrom = dateFrom;
        if (dateTo) filters.dateTo = dateTo;
        if (filterKarat) filters.karat = filterKarat;
        if (filterUserId) filters.userId = filterUserId;

        const result = await getSales(filters as Parameters<typeof getSales>[0]);
        if (result.success && result.data) {
          setSalesData(result.data as SalesData);
        } else {
          toast.error(result.error || "Erreur lors du chargement des ventes");
        }
      } catch {
        toast.error("Erreur de connexion");
      } finally {
        setIsLoading(false);
      }
    },
    [dateFrom, dateTo, filterKarat, filterUserId]
  );

  // ---- Toggle row expansion ----
  const toggleRow = useCallback((id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // ---- Generate receipt for a sale ----
  const handlePrintReceipt = useCallback((sale: Sale) => {
    try {
      const doc = generateSaleReceipt({
        id: sale.id,
        createdAt: sale.createdAt,
        user: { name: sale.user.name || sale.user.username },
        totalAmount: sale.totalAmount,
        items: sale.items.map((item) => ({
          serialNumber: item.serialNumber,
          description: item.description,
          karat: item.karat,
          weight: item.weight,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })),
      });
      doc.save(`recu-vente-${sale.id}.pdf`);
      toast.success("Recu genere avec succes");
    } catch {
      toast.error("Erreur lors de la generation du recu");
    }
  }, []);

  // ---- Export all visible sales ----
  const handleExport = useCallback(() => {
    if (!salesData || salesData.sales.length === 0) {
      toast.error("Aucune vente a exporter");
      return;
    }

    const headers = [
      "ID",
      "Date",
      "Vendeur",
      "Articles",
      "Total",
    ];
    const rows = salesData.sales.map((sale) => [
      sale.id,
      new Date(sale.createdAt).toLocaleDateString("fr-FR"),
      sale.user.name || sale.user.username,
      sale.items.length.toString(),
      sale.totalAmount.toFixed(2),
    ]);

    const csvContent = [
      headers.join(";"),
      ...rows.map((row) => row.join(";")),
    ].join("\n");

    const blob = new Blob(["\ufeff" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ventes-${dateFrom}-${dateTo}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV telecharge");
  }, [salesData, dateFrom, dateTo]);

  const sales = salesData?.sales ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historique des ventes"
        description={`${salesData?.total ?? 0} vente${(salesData?.total ?? 0) !== 1 ? "s" : ""} trouvee${(salesData?.total ?? 0) !== 1 ? "s" : ""}`}
      >
        <Button asChild variant="outline">
          <Link href="/sales/new">
            <Plus className="h-4 w-4" />
            Nouvelle vente
          </Link>
        </Button>
      </PageHeader>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle
              className="text-base flex items-center gap-2 cursor-pointer select-none"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
              Filtres
              {showFilters ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={sales.length === 0}
              >
                <Download className="h-4 w-4" />
                Exporter CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        {showFilters && (
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="dateFrom">Date debut</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="dateTo">Date fin</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="karat">Carat</Label>
                <select
                  id="karat"
                  value={filterKarat}
                  onChange={(e) => setFilterKarat(e.target.value)}
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Tous</option>
                  <option value="K9">9 carats</option>
                  <option value="K18">18 carats</option>
                </select>
              </div>
              {isAdmin && (
                <div>
                  <Label htmlFor="userId">Vendeur</Label>
                  <Input
                    id="userId"
                    type="text"
                    placeholder="ID du vendeur"
                    value={filterUserId}
                    onChange={(e) => setFilterUserId(e.target.value)}
                    className="mt-1"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => fetchSales(1)} disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Rechercher
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Sales table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : sales.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Aucune vente trouvee"
              description="Modifiez les filtres ou enregistrez une nouvelle vente."
            >
              <Button asChild>
                <Link href="/sales/new">
                  <Plus className="h-4 w-4" />
                  Nouvelle vente
                </Link>
              </Button>
            </EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Date</TableHead>
                    <TableHead>Vendeur</TableHead>
                    <TableHead className="text-center">Articles</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => {
                    const isExpanded = expandedRows.has(sale.id);
                    return (
                      <>
                        <TableRow
                          key={sale.id}
                          className="cursor-pointer"
                          onClick={() => toggleRow(sale.id)}
                        >
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDateTime(sale.createdAt)}
                          </TableCell>
                          <TableCell>
                            {sale.user.name || sale.user.username}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary">
                              {sale.items.length}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold text-gold">
                            {formatCurrency(sale.totalAmount)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div
                              className="flex justify-end gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Voir les details"
                              >
                                <Link href={`/sales/${sale.id}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Imprimer le recu"
                                onClick={() => handlePrintReceipt(sale)}
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow key={`${sale.id}-details`}>
                            <TableCell colSpan={6} className="bg-muted/30 p-0">
                              <div className="px-8 py-3">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="text-muted-foreground">
                                      <th className="text-left py-1 font-medium">
                                        N&deg; Serie
                                      </th>
                                      <th className="text-left py-1 font-medium">
                                        Description
                                      </th>
                                      <th className="text-left py-1 font-medium">
                                        Carat
                                      </th>
                                      <th className="text-right py-1 font-medium">
                                        Poids
                                      </th>
                                      <th className="text-right py-1 font-medium">
                                        Qte
                                      </th>
                                      <th className="text-right py-1 font-medium">
                                        Prix unit.
                                      </th>
                                      <th className="text-right py-1 font-medium">
                                        Total
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {sale.items.map((item) => (
                                      <tr
                                        key={item.id}
                                        className="border-t border-border/50"
                                      >
                                        <td className="py-1.5 font-mono text-xs">
                                          {item.serialNumber}
                                        </td>
                                        <td className="py-1.5">
                                          {item.description}
                                        </td>
                                        <td className="py-1.5">
                                          <Badge variant="outline" className="text-xs">
                                            {item.karat === "K9" ? "9K" : "18K"}
                                          </Badge>
                                        </td>
                                        <td className="py-1.5 text-right">
                                          {formatWeight(item.weight)}
                                        </td>
                                        <td className="py-1.5 text-right">
                                          {item.quantity}
                                        </td>
                                        <td className="py-1.5 text-right">
                                          {formatCurrency(item.unitPrice)}
                                        </td>
                                        <td className="py-1.5 text-right font-medium">
                                          {formatCurrency(item.totalPrice)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    Page {currentPage} sur {totalPages} ({salesData?.total} resultats)
                  </p>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1 || isLoading}
                      onClick={() => fetchSales(currentPage - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Precedent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages || isLoading}
                      onClick={() => fetchSales(currentPage + 1)}
                    >
                      Suivant
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
