"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Users,
  Tags,
  Diamond,
  Package,
  AlertTriangle,
  Download,
  Calendar,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getRevenueReport,
  getRevenueByEmployee,
  getRevenueByCategory,
  getRevenueByKarat,
  getStockValuation,
  getLowStockReport,
} from "@/actions/reports";
import { cn, formatCurrency } from "@/lib/utils";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CHART_COLORS = [
  "hsl(43, 74%, 49%)",
  "hsl(173, 58%, 39%)",
  "hsl(197, 37%, 24%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(262, 52%, 47%)",
];

type Period = "day" | "week" | "month";

// ---------------------------------------------------------------------------
// Helper: default dates (last 30 days)
// ---------------------------------------------------------------------------

function getDefaultDateRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().split("T")[0],
    to: to.toISOString().split("T")[0],
  };
}

// ---------------------------------------------------------------------------
// Chart Tooltip
// ---------------------------------------------------------------------------

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name?: string; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border bg-card px-3 py-2 shadow-md">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name ? `${entry.name}: ` : ""}
          {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CSV export helper
// ---------------------------------------------------------------------------

function exportCSV(headers: string[], rows: string[][], filename: string) {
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
  link.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  toast.success("Export CSV termine");
}

// ---------------------------------------------------------------------------
// Date Range Picker
// ---------------------------------------------------------------------------

function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
}: {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Date debut</Label>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="date"
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
            className="h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Date fin</Label>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            className="h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading indicator
// ---------------------------------------------------------------------------

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stat Card (compact)
// ---------------------------------------------------------------------------

function StatCard({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Tab 1: Revenue
// ---------------------------------------------------------------------------

function RevenueTab() {
  const defaults = getDefaultDateRange();
  const [dateFrom, setDateFrom] = useState(defaults.from);
  const [dateTo, setDateTo] = useState(defaults.to);
  const [period, setPeriod] = useState<Period>("day");
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<
    Array<{ period: string; revenue: number; salesCount: number }>
  >([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getRevenueReport({
        dateFrom,
        dateTo,
        groupBy: period,
      });
      if (result.success && result.data) {
        setChartData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement des revenus");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalRevenue = chartData.reduce((sum, d) => sum + d.revenue, 0);
  const averagePerPeriod =
    chartData.length > 0 ? totalRevenue / chartData.length : 0;
  const bestPeriod =
    chartData.length > 0
      ? chartData.reduce((best, d) =>
          d.revenue > best.revenue ? d : best, chartData[0])
      : null;

  const handleExport = () => {
    exportCSV(
      ["Periode", "Revenu", "Nombre de ventes"],
      chartData.map((d) => [d.period, d.revenue.toString(), d.salesCount.toString()]),
      "revenus"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DateRangePicker
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
        />

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border p-1">
            {(
              [
                { value: "day", label: "Jour" },
                { value: "week", label: "Semaine" },
                { value: "month", label: "Mois" },
              ] as const
            ).map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  period === p.value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : chartData.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="Aucune donnee de revenu"
          description="Aucune vente n'a ete enregistree pour cette periode."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Revenu total"
              value={formatCurrency(totalRevenue)}
            />
            <StatCard
              label="Moyenne par periode"
              value={formatCurrency(averagePerPeriod)}
            />
            <StatCard
              label="Meilleure periode"
              value={
                bestPeriod
                  ? `${formatCurrency(bestPeriod.revenue)} (${bestPeriod.period})`
                  : "\u2014"
              }
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Revenus par periode</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="period"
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
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar
                    dataKey="revenue"
                    name="Revenu"
                    fill={CHART_COLORS[0]}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={50}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: By Employee
// ---------------------------------------------------------------------------

function ByEmployeeTab() {
  const defaults = getDefaultDateRange();
  const [dateFrom, setDateFrom] = useState(defaults.from);
  const [dateTo, setDateTo] = useState(defaults.to);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Array<{
      userId: string;
      name: string;
      username: string;
      revenue: number;
      salesCount: number;
      itemsSold: number;
    }>
  >([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getRevenueByEmployee({ dateFrom, dateTo });
      if (result.success && result.data) {
        setData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = () => {
    exportCSV(
      ["Employe", "Revenu", "Nombre de ventes", "Articles vendus"],
      data.map((d) => [
        d.name,
        d.revenue.toString(),
        d.salesCount.toString(),
        d.itemsSold.toString(),
      ]),
      "revenus_par_employe"
    );
  };

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DateRangePicker
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
        />
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Exporter
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucune donnee"
          description="Aucune vente n'a ete enregistree pour cette periode."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Performance par employe</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.map((employee, index) => (
                <div key={employee.userId} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{employee.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {employee.salesCount} vente{employee.salesCount !== 1 ? "s" : ""}
                          {" "}&middot;{" "}
                          {employee.itemsSold} article{employee.itemsSold !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(employee.revenue)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(employee.revenue / maxRevenue) * 100}%`,
                        backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: By Category
// ---------------------------------------------------------------------------

function ByCategoryTab() {
  const defaults = getDefaultDateRange();
  const [dateFrom, setDateFrom] = useState(defaults.from);
  const [dateTo, setDateTo] = useState(defaults.to);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Array<{ category: string; revenue: number; itemsSold: number }>
  >([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getRevenueByCategory({ dateFrom, dateTo });
      if (result.success && result.data) {
        setData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const dataWithPct = data.map((d) => ({
    ...d,
    percentage: totalRevenue > 0 ? (d.revenue / totalRevenue) * 100 : 0,
  }));

  const handleExport = () => {
    exportCSV(
      ["Categorie", "Revenu", "Pourcentage", "Articles vendus"],
      dataWithPct.map((d) => [
        d.category,
        d.revenue.toString(),
        `${d.percentage.toFixed(1)}%`,
        d.itemsSold.toString(),
      ]),
      "revenus_par_categorie"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DateRangePicker
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
        />
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Exporter
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Aucune donnee"
          description="Aucune vente n'a ete enregistree pour cette periode."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Repartition par categorie</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={dataWithPct}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    paddingAngle={3}
                    dataKey="revenue"
                    nameKey="category"
                    label={(entry) => {
                      const { category, percentage } = entry as unknown as { category: string; percentage: number };
                      return `${category} (${percentage.toFixed(1)}%)`;
                    }}
                    labelLine={true}
                  >
                    {dataWithPct.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details par categorie</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Categorie
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Revenu
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        %
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataWithPct.map((item, index) => (
                      <tr
                        key={item.category}
                        className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  CHART_COLORS[index % CHART_COLORS.length],
                              }}
                            />
                            {item.category}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(item.revenue)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {item.percentage.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 4: By Karat
// ---------------------------------------------------------------------------

function ByKaratTab() {
  const defaults = getDefaultDateRange();
  const [dateFrom, setDateFrom] = useState(defaults.from);
  const [dateTo, setDateTo] = useState(defaults.to);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Array<{ karat: string; revenue: number; itemsSold: number }>
  >([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getRevenueByKarat({ dateFrom, dateTo });
      if (result.success && result.data) {
        setData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const dataWithPct = data.map((d) => ({
    ...d,
    percentage: totalRevenue > 0 ? (d.revenue / totalRevenue) * 100 : 0,
  }));

  const handleExport = () => {
    exportCSV(
      ["Carat", "Revenu", "Pourcentage", "Articles vendus"],
      dataWithPct.map((d) => [
        d.karat === "K9" ? "9 carats" : "18 carats",
        d.revenue.toString(),
        `${d.percentage.toFixed(1)}%`,
        d.itemsSold.toString(),
      ]),
      "revenus_par_carat"
    );
  };

  const karatColors: Record<string, string> = {
    K9: CHART_COLORS[1],
    K18: CHART_COLORS[0],
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DateRangePicker
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
        />
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Exporter
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Diamond}
          title="Aucune donnee"
          description="Aucune vente n'a ete enregistree pour cette periode."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Repartition 9K vs 18K</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={dataWithPct}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={130}
                    paddingAngle={4}
                    dataKey="revenue"
                    nameKey="karat"
                    label={(entry) => {
                      const { karat, percentage } = entry as unknown as { karat: string; percentage: number };
                      return `${karat === "K9" ? "9 carats" : "18 carats"} (${percentage.toFixed(1)}%)`;
                    }}
                    labelLine={true}
                  >
                    {dataWithPct.map((entry) => (
                      <Cell
                        key={entry.karat}
                        fill={karatColors[entry.karat] || CHART_COLORS[2]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Legend
                    formatter={(value: string) =>
                      value === "K9" ? "9 carats" : value === "K18" ? "18 carats" : value
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {dataWithPct.map((item) => (
              <Card key={item.karat}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{
                          backgroundColor: karatColors[item.karat] || CHART_COLORS[2],
                        }}
                      />
                      <h3 className="font-semibold">
                        {item.karat === "K9" ? "9 carats" : "18 carats"}
                      </h3>
                    </div>
                    <Badge variant="outline">{item.percentage.toFixed(1)}%</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Revenu</p>
                      <p className="text-lg font-bold">{formatCurrency(item.revenue)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Articles vendus</p>
                      <p className="text-lg font-bold">{item.itemsSold}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 5: Stock Valuation
// ---------------------------------------------------------------------------

function StockValuationTab() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    totalValue: number;
    byCategory: Array<{ category: string; totalValue: number; totalItems: number }>;
    byKarat: Array<{ karat: string; totalValue: number; totalItems: number }>;
  }>({ totalValue: 0, byCategory: [], byKarat: [] });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStockValuation();
      if (result.success && result.data) {
        setData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = () => {
    const categoryRows = data.byCategory.map((d) => [
      "Categorie",
      d.category,
      d.totalValue.toString(),
      d.totalItems.toString(),
    ]);
    const karatRows = data.byKarat.map((d) => [
      "Carat",
      d.karat === "K9" ? "9 carats" : "18 carats",
      d.totalValue.toString(),
      d.totalItems.toString(),
    ]);
    exportCSV(
      ["Type", "Nom", "Valeur", "Nombre d'articles"],
      [...categoryRows, ...karatRows],
      "valorisation_stock"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Exporter
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <Card className="border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <Package className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Valeur totale du stock
                  </p>
                  <p className="text-3xl font-bold tracking-tight">
                    {formatCurrency(data.totalValue)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Par categorie</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {data.byCategory.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    Aucune donnee disponible
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                            Categorie
                          </th>
                          <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                            Articles
                          </th>
                          <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                            Valeur
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.byCategory.map((item, index) => (
                          <tr
                            key={item.category}
                            className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                          >
                            <td className="px-4 py-3 font-medium">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-3 w-3 rounded-full shrink-0"
                                  style={{
                                    backgroundColor:
                                      CHART_COLORS[index % CHART_COLORS.length],
                                  }}
                                />
                                {item.category}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {item.totalItems}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-medium">
                              {formatCurrency(item.totalValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Par carat</CardTitle>
              </CardHeader>
              <CardContent>
                {data.byKarat.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    Aucune donnee disponible
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.byKarat.map((item) => {
                      const pct =
                        data.totalValue > 0
                          ? (item.totalValue / data.totalValue) * 100
                          : 0;
                      return (
                        <div key={item.karat} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">
                              {item.karat === "K9" ? "9 carats" : "18 carats"}
                            </span>
                            <span className="text-sm font-semibold tabular-nums">
                              {formatCurrency(item.totalValue)}
                            </span>
                          </div>
                          <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${pct}%`,
                                backgroundColor:
                                  item.karat === "K18"
                                    ? CHART_COLORS[0]
                                    : CHART_COLORS[1],
                              }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.totalItems} article{item.totalItems !== 1 ? "s" : ""}{" "}
                            &middot; {pct.toFixed(1)}%
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 6: Low Stock
// ---------------------------------------------------------------------------

function LowStockTab() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Array<{
      id: string;
      serialNumber: string;
      description: string;
      quantity: number;
      lowStockThreshold: number;
      category: { id: string; name: string };
    }>
  >([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getLowStockReport();
      if (result.success && result.data) {
        setData(result.data);
      }
    } catch {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = () => {
    exportCSV(
      ["N. Serie", "Description", "Categorie", "Quantite", "Seuil", "Statut"],
      data.map((d) => [
        d.serialNumber,
        d.description,
        d.category.name,
        d.quantity.toString(),
        d.lowStockThreshold.toString(),
        d.quantity === 0 ? "Rupture" : "Stock bas",
      ]),
      "stock_bas"
    );
  };

  const getStatusBadge = (item: { quantity: number }) => {
    if (item.quantity === 0) {
      return <Badge variant="destructive">Rupture</Badge>;
    }
    return <Badge variant="warning">Stock bas</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Exporter
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : data.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="Aucune alerte de stock"
          description="Tous les produits sont au-dessus de leur seuil de stock minimal."
        />
      ) : (
        <>
          <div className="flex items-start gap-3 rounded-xl border border-yellow-200 dark:border-yellow-900 bg-yellow-50 dark:bg-yellow-950/20 p-4">
            <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400">
                {data.length} produit{data.length !== 1 ? "s" : ""} en alerte
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-500 mt-1">
                Ces produits sont en dessous de leur seuil de stock minimal et
                necessitent votre attention.
              </p>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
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
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Qte actuelle
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                        Seuil
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                        Statut
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((item) => (
                      <tr
                        key={item.id}
                        className={cn(
                          "border-b last:border-0 hover:bg-muted/30 transition-colors",
                          item.quantity === 0
                            ? "bg-red-50/50 dark:bg-red-950/10"
                            : "bg-yellow-50/50 dark:bg-yellow-950/10"
                        )}
                      >
                        <td className="px-4 py-3 font-mono text-xs">
                          {item.serialNumber}
                        </td>
                        <td className="px-4 py-3 max-w-[200px] truncate">
                          {item.description}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {item.category.name}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <span
                            className={cn(
                              "font-medium",
                              item.quantity === 0
                                ? "text-destructive"
                                : "text-yellow-600 dark:text-yellow-500"
                            )}
                          >
                            {item.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {item.lowStockThreshold}
                        </td>
                        <td className="px-4 py-3">{getStatusBadge(item)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function ReportsContent() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapports"
        description="Analyses et statistiques de votre activite"
      />

      <Tabs defaultValue="revenue" className="space-y-6">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="revenue" className="gap-1.5">
            <TrendingUp className="h-4 w-4" />
            Revenus
          </TabsTrigger>
          <TabsTrigger value="employee" className="gap-1.5">
            <Users className="h-4 w-4" />
            Par employe
          </TabsTrigger>
          <TabsTrigger value="category" className="gap-1.5">
            <Tags className="h-4 w-4" />
            Par categorie
          </TabsTrigger>
          <TabsTrigger value="karat" className="gap-1.5">
            <Diamond className="h-4 w-4" />
            Par carat
          </TabsTrigger>
          <TabsTrigger value="valuation" className="gap-1.5">
            <Package className="h-4 w-4" />
            Valorisation stock
          </TabsTrigger>
          <TabsTrigger value="low-stock" className="gap-1.5">
            <AlertTriangle className="h-4 w-4" />
            Stock bas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="revenue">
          <RevenueTab />
        </TabsContent>

        <TabsContent value="employee">
          <ByEmployeeTab />
        </TabsContent>

        <TabsContent value="category">
          <ByCategoryTab />
        </TabsContent>

        <TabsContent value="karat">
          <ByKaratTab />
        </TabsContent>

        <TabsContent value="valuation">
          <StockValuationTab />
        </TabsContent>

        <TabsContent value="low-stock">
          <LowStockTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
