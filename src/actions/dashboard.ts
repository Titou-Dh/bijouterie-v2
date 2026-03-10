"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";

// ─── getDashboardStats ─────────────────────────────

export async function getDashboardStats() {
  try {
    await requireAuth();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [activeProducts, todaySales, totalCategories] = await Promise.all([
      prisma.product.findMany({
        where: { archived: false },
        select: { quantity: true, purchasePrice: true, lowStockThreshold: true },
      }),
      prisma.sale.findMany({
        where: { createdAt: { gte: today, lt: tomorrow } },
        include: { items: { select: { quantity: true } } },
      }),
      prisma.category.count(),
    ]);

    const totalStockValue = activeProducts.reduce(
      (sum, p) => sum + p.quantity * p.purchasePrice,
      0
    );

    const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

    const itemsSoldToday = todaySales.reduce(
      (sum, s) => sum + s.items.reduce((iSum, item) => iSum + item.quantity, 0),
      0
    );

    const lowStockCount = activeProducts.filter(
      (p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold
    ).length;

    return {
      success: true,
      data: {
        totalStockValue,
        todayRevenue,
        itemsSoldToday,
        lowStockCount,
        totalProducts: activeProducts.length,
        totalCategories,
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des statistiques" };
  }
}

// ─── getRecentSales ────────────────────────────────

export async function getRecentSales(limit: number = 5) {
  try {
    await requireAuth();

    const sales = await prisma.sale.findMany({
      include: {
        user: { select: { id: true, name: true, username: true } },
        items: { select: { quantity: true, description: true, categoryName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return { success: true, data: sales };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des ventes récentes" };
  }
}

// ─── getRevenueChart ───────────────────────────────

export async function getRevenueChart(period: "week" | "month" | "year") {
  try {
    await requireAuth();

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case "week":
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
        break;
      case "month":
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 29);
        startDate.setHours(0, 0, 0, 0);
        break;
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    const sales = await prisma.sale.findMany({
      where: { createdAt: { gte: startDate } },
      select: { totalAmount: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });

    if (period === "year") {
      // Group by month
      const monthlyData: Record<string, number> = {};
      for (let m = 0; m < 12; m++) {
        const key = `${now.getFullYear()}-${String(m + 1).padStart(2, "0")}`;
        monthlyData[key] = 0;
      }
      for (const sale of sales) {
        const d = new Date(sale.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        if (monthlyData[key] !== undefined) {
          monthlyData[key] += sale.totalAmount;
        }
      }
      const chartData = Object.entries(monthlyData).map(([date, revenue]) => ({
        date,
        revenue,
      }));
      return { success: true, data: chartData };
    } else {
      // Group by day
      const dailyData: Record<string, number> = {};
      const days = period === "week" ? 7 : 30;
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const key = d.toISOString().split("T")[0];
        dailyData[key] = 0;
      }
      for (const sale of sales) {
        const key = new Date(sale.createdAt).toISOString().split("T")[0];
        if (dailyData[key] !== undefined) {
          dailyData[key] += sale.totalAmount;
        }
      }
      const chartData = Object.entries(dailyData).map(([date, revenue]) => ({
        date,
        revenue,
      }));
      return { success: true, data: chartData };
    }
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des données du graphique" };
  }
}

// ─── getRevenueByCategoryChart ─────────────────────

export async function getRevenueByCategoryChart() {
  try {
    await requireAuth();

    const saleItems = await prisma.saleItem.findMany({
      select: { categoryName: true, totalPrice: true },
    });

    const categoryRevenue: Record<string, number> = {};
    for (const item of saleItems) {
      categoryRevenue[item.categoryName] =
        (categoryRevenue[item.categoryName] ?? 0) + item.totalPrice;
    }

    const chartData = Object.entries(categoryRevenue)
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    return { success: true, data: chartData };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des données par catégorie" };
  }
}

// ─── getRevenueByKaratChart ────────────────────────

export async function getRevenueByKaratChart() {
  try {
    await requireAuth();

    const saleItems = await prisma.saleItem.findMany({
      select: { karat: true, totalPrice: true },
    });

    const karatRevenue: Record<string, number> = {};
    for (const item of saleItems) {
      karatRevenue[item.karat] = (karatRevenue[item.karat] ?? 0) + item.totalPrice;
    }

    const chartData = Object.entries(karatRevenue).map(([karat, revenue]) => ({
      karat,
      revenue,
    }));

    return { success: true, data: chartData };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des données par karat" };
  }
}
