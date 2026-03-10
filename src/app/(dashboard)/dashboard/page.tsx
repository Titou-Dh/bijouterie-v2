import { requireAuth } from "@/lib/auth-utils";
import {
  getDashboardStats,
  getRecentSales,
  getRevenueChart,
} from "@/actions/dashboard";
import { DashboardContent } from "./dashboard-content";

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const user = await requireAuth();

  const [statsResult, recentSalesResult, revenueDataResult] = await Promise.all([
    getDashboardStats(),
    getRecentSales(5),
    getRevenueChart("month"),
  ]);

  const defaultStats = {
    totalStockValue: 0,
    revenueToday: 0,
    itemsSoldToday: 0,
    lowStockCount: 0,
  };

  const stats = statsResult.success && statsResult.data
    ? {
        totalStockValue: statsResult.data.totalStockValue,
        revenueToday: statsResult.data.todayRevenue,
        itemsSoldToday: statsResult.data.itemsSoldToday,
        lowStockCount: statsResult.data.lowStockCount,
      }
    : defaultStats;

  const recentSales =
    recentSalesResult.success && recentSalesResult.data
      ? recentSalesResult.data.map((sale) => ({
          id: sale.id,
          createdAt: sale.createdAt,
          userName: sale.user.name || sale.user.username,
          total: sale.totalAmount,
          itemCount: sale.items.reduce((sum, item) => sum + item.quantity, 0),
        }))
      : [];

  const revenueData =
    revenueDataResult.success && revenueDataResult.data
      ? revenueDataResult.data
      : [];

  return (
    <DashboardContent
      stats={stats}
      recentSales={recentSales}
      revenueData={revenueData}
      userRole={user.role}
      userName={user.name || ""}
    />
  );
}
