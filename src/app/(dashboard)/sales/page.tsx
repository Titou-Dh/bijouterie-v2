import Link from "next/link";
import { ShoppingCart, Plus, History, TrendingUp, Package } from "lucide-react";
import { requireAuth } from "@/lib/auth-utils";
import { getTodaySales } from "@/actions/sales";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Ventes" };

export default async function SalesPage() {
  await requireAuth();

  const todayResult = await getTodaySales();
  const todaySales =
    todayResult.success && todayResult.data ? todayResult.data : [];

  const todayTotal = todaySales.reduce(
    (sum: number, s: { totalAmount: number }) => sum + s.totalAmount,
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ventes"
        description="Gerez vos ventes et consultez l'historique"
      >
        <Button asChild>
          <Link href="/sales/new">
            <Plus className="h-4 w-4" />
            Nouvelle vente
          </Link>
        </Button>
      </PageHeader>

      {/* Quick action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* New sale card */}
        <Link href="/sales/new" className="group">
          <Card className="h-full transition-shadow hover:shadow-md border-gold/20 hover:border-gold/40">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold group-hover:bg-gold/20 transition-colors">
                <Plus className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold">Nouvelle vente</p>
                <p className="text-sm text-muted-foreground">
                  Enregistrer une nouvelle vente
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* History card */}
        <Link href="/sales/history" className="group">
          <Card className="h-full transition-shadow hover:shadow-md">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
                <History className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold">Historique</p>
                <p className="text-sm text-muted-foreground">
                  Consulter toutes les ventes
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Today summary card */}
        <Card className="sm:col-span-2 lg:col-span-1">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold">{formatCurrency(todayTotal)}</p>
              <p className="text-sm text-muted-foreground">
                {todaySales.length} vente{todaySales.length !== 1 ? "s" : ""}{" "}
                aujourd&apos;hui
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's sales detail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShoppingCart className="h-5 w-5 text-gold" />
            Ventes du jour
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todaySales.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">
                Aucune vente enregistree aujourd&apos;hui.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link href="/sales/new">
                  <Plus className="h-4 w-4" />
                  Commencer une vente
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySales.map(
                (sale: {
                  id: string;
                  createdAt: string | Date;
                  totalAmount: number;
                  user: { name: string | null };
                  items: { quantity: number; description: string }[];
                }) => (
                  <Link
                    key={sale.id}
                    href={`/sales/${sale.id}`}
                    className="flex items-center justify-between gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">
                          {sale.user?.name || "Utilisateur"}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(sale.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {sale.items.length} article
                        {sale.items.length !== 1 ? "s" : ""}
                        {" - "}
                        {sale.items
                          .slice(0, 2)
                          .map((i: { description: string }) => i.description)
                          .join(", ")}
                        {sale.items.length > 2 ? "..." : ""}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-gold shrink-0">
                      {formatCurrency(sale.totalAmount)}
                    </span>
                  </Link>
                ),
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
