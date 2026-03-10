"use client";

import Link from "next/link";
import {
  Package,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DashboardStats {
  totalStockValue: number;
  revenueToday: number;
  itemsSoldToday: number;
  lowStockCount: number;
}

interface RecentSale {
  id: string;
  createdAt: string | Date;
  userName: string;
  total: number;
  itemCount: number;
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
}

interface DashboardContentProps {
  stats: DashboardStats;
  recentSales: RecentSale[];
  revenueData: RevenueDataPoint[];
  userRole: string;
  userName: string;
}

// ---------------------------------------------------------------------------
// KPI Card
// ---------------------------------------------------------------------------

interface KpiCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconClassName: string;
  valueClassName?: string;
}

function KpiCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  valueClassName,
}: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden">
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
            <p
              className={cn(
                "mt-1 text-2xl font-bold tracking-tight",
                valueClassName
              )}
            >
              {value}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Chart Tooltip
// ---------------------------------------------------------------------------

function ChartTooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-md">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{formatCurrency(payload[0].value)}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function DashboardContent({
  stats,
  recentSales,
  revenueData,
  userRole,
  userName,
}: DashboardContentProps) {
  const isAdmin = userRole === "ADMIN";
  const greeting = userName ? `Bienvenue, ${userName}` : "Bienvenue";

  // ---- KPI definitions ----
  const kpis: KpiCardProps[] = isAdmin
    ? [
        {
          label: "Valeur du stock",
          value: formatCurrency(stats.totalStockValue),
          icon: Package,
          iconClassName: "bg-primary/10 text-primary",
        },
        {
          label: "Revenus du jour",
          value: formatCurrency(stats.revenueToday),
          icon: TrendingUp,
          iconClassName: "bg-success/10 text-success",
        },
        {
          label: "Articles vendus aujourd'hui",
          value: stats.itemsSoldToday,
          icon: ShoppingCart,
          iconClassName: "bg-gold/10 text-gold",
        },
        {
          label: "Alertes stock bas",
          value: stats.lowStockCount,
          icon: AlertTriangle,
          iconClassName: "bg-warning/10 text-warning",
          valueClassName:
            stats.lowStockCount > 0 ? "text-warning" : undefined,
        },
      ]
    : [
        {
          label: "Revenus du jour",
          value: formatCurrency(stats.revenueToday),
          icon: TrendingUp,
          iconClassName: "bg-success/10 text-success",
        },
        {
          label: "Articles vendus aujourd'hui",
          value: stats.itemsSoldToday,
          icon: ShoppingCart,
          iconClassName: "bg-gold/10 text-gold",
        },
      ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Tableau de bord"
        description={greeting}
      />

      {/* KPI Cards */}
      <div
        className={cn(
          "grid gap-4",
          isAdmin
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      {/* Chart + Recent Sales Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Revenus &mdash; 30 derniers jours
            </CardTitle>
          </CardHeader>
          <CardContent>
            {revenueData.length === 0 ? (
              <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                Aucune donnee de revenu disponible.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={revenueData}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    className="fill-muted-foreground"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    className="fill-muted-foreground"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                    }
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="revenue"
                    fill="hsl(var(--gold))"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ventes recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentSales.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aucune vente recente.
              </p>
            ) : (
              <div className="space-y-4">
                {recentSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-none truncate">
                        {sale.userName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDateTime(sale.createdAt)} &middot;{" "}
                        {sale.itemCount}{" "}
                        {sale.itemCount > 1 ? "articles" : "article"}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold">
                      {formatCurrency(sale.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Link
              href="/sales"
              className="mt-4 flex items-center gap-1 text-sm font-medium text-gold hover:underline"
            >
              Voir toutes les ventes
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alerts (admin only) */}
      {isAdmin && stats.lowStockCount > 0 && (
        <Card className="border-warning/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-warning">
              <AlertTriangle className="h-5 w-5" />
              Alertes de stock bas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-warning">
                {stats.lowStockCount}
              </span>{" "}
              {stats.lowStockCount > 1
                ? "produits sont en dessous du seuil de stock minimal."
                : "produit est en dessous du seuil de stock minimal."}
            </p>
            <Link
              href="/inventory?filter=low-stock"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-warning hover:underline"
            >
              Voir les produits concernés
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
