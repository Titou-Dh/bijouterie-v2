"use server";

import { prisma } from "@/lib/prisma";
import { Karat } from "@/generated/prisma/client";
import { requireAuth } from "@/lib/auth-utils";

// ─── Types ─────────────────────────────────────────

interface RevenueReportFilters {
  dateFrom?: string;
  dateTo?: string;
  groupBy?: "day" | "week" | "month";
}

interface DateRangeFilter {
  dateFrom?: string;
  dateTo?: string;
}

// ─── Helper ────────────────────────────────────────

function buildDateFilter(dateFrom?: string, dateTo?: string): object | undefined {
  if (!dateFrom && !dateTo) return undefined;

  const filter: Record<string, Date> = {};
  if (dateFrom) {
    filter.gte = new Date(dateFrom);
  }
  if (dateTo) {
    const endDate = new Date(dateTo);
    endDate.setHours(23, 59, 59, 999);
    filter.lte = endDate;
  }
  return filter;
}

// ─── getRevenueReport ──────────────────────────────

export async function getRevenueReport(filters: RevenueReportFilters = {}) {
  try {
    await requireAuth();

    const { dateFrom, dateTo, groupBy = "day" } = filters;

    const dateFilter = buildDateFilter(dateFrom, dateTo);

    const sales = await prisma.sale.findMany({
      where: dateFilter ? { createdAt: dateFilter } : {},
      select: { totalAmount: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });

    const grouped: Record<string, { revenue: number; count: number }> = {};

    for (const sale of sales) {
      const d = new Date(sale.createdAt);
      let key: string;

      switch (groupBy) {
        case "day":
          key = d.toISOString().split("T")[0];
          break;
        case "week": {
          const weekStart = new Date(d);
          weekStart.setDate(d.getDate() - d.getDay());
          key = weekStart.toISOString().split("T")[0];
          break;
        }
        case "month":
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          break;
      }

      if (!grouped[key]) {
        grouped[key] = { revenue: 0, count: 0 };
      }
      grouped[key].revenue += sale.totalAmount;
      grouped[key].count += 1;
    }

    const report = Object.entries(grouped).map(([period, data]) => ({
      period,
      revenue: data.revenue,
      salesCount: data.count,
    }));

    return { success: true, data: report };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport de revenus" };
  }
}

// ─── getRevenueByEmployee ──────────────────────────

export async function getRevenueByEmployee(dateRange?: DateRangeFilter) {
  try {
    await requireAuth();

    const dateFilter = buildDateFilter(dateRange?.dateFrom, dateRange?.dateTo);

    const sales = await prisma.sale.findMany({
      where: dateFilter ? { createdAt: dateFilter } : {},
      select: {
        totalAmount: true,
        userId: true,
        user: { select: { id: true, name: true, username: true } },
        items: { select: { quantity: true } },
      },
    });

    const employeeMap: Record<
      string,
      { name: string; username: string; revenue: number; salesCount: number; itemsSold: number }
    > = {};

    for (const sale of sales) {
      if (!employeeMap[sale.userId]) {
        employeeMap[sale.userId] = {
          name: sale.user.name,
          username: sale.user.username,
          revenue: 0,
          salesCount: 0,
          itemsSold: 0,
        };
      }
      employeeMap[sale.userId].revenue += sale.totalAmount;
      employeeMap[sale.userId].salesCount += 1;
      employeeMap[sale.userId].itemsSold += sale.items.reduce(
        (sum, item) => sum + item.quantity,
        0
      );
    }

    const report = Object.entries(employeeMap)
      .map(([userId, data]) => ({ userId, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    return { success: true, data: report };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport par employé" };
  }
}

// ─── getRevenueByCategory ──────────────────────────

export async function getRevenueByCategory(dateRange?: DateRangeFilter) {
  try {
    await requireAuth();

    const dateFilter = buildDateFilter(dateRange?.dateFrom, dateRange?.dateTo);

    const saleItems = await prisma.saleItem.findMany({
      where: dateFilter ? { sale: { createdAt: dateFilter } } : {},
      select: {
        categoryName: true,
        totalPrice: true,
        quantity: true,
      },
    });

    const categoryMap: Record<
      string,
      { revenue: number; itemsSold: number }
    > = {};

    for (const item of saleItems) {
      if (!categoryMap[item.categoryName]) {
        categoryMap[item.categoryName] = { revenue: 0, itemsSold: 0 };
      }
      categoryMap[item.categoryName].revenue += item.totalPrice;
      categoryMap[item.categoryName].itemsSold += item.quantity;
    }

    const report = Object.entries(categoryMap)
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    return { success: true, data: report };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport par catégorie" };
  }
}

// ─── getRevenueByKarat ─────────────────────────────

export async function getRevenueByKarat(dateRange?: DateRangeFilter) {
  try {
    await requireAuth();

    const dateFilter = buildDateFilter(dateRange?.dateFrom, dateRange?.dateTo);

    const saleItems = await prisma.saleItem.findMany({
      where: dateFilter ? { sale: { createdAt: dateFilter } } : {},
      select: {
        karat: true,
        totalPrice: true,
        quantity: true,
      },
    });

    const karatMap: Record<string, { revenue: number; itemsSold: number }> = {};

    for (const item of saleItems) {
      if (!karatMap[item.karat]) {
        karatMap[item.karat] = { revenue: 0, itemsSold: 0 };
      }
      karatMap[item.karat].revenue += item.totalPrice;
      karatMap[item.karat].itemsSold += item.quantity;
    }

    const report = Object.entries(karatMap)
      .map(([karat, data]) => ({ karat: karat as Karat, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    return { success: true, data: report };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport par karat" };
  }
}

// ─── getStockValuation ─────────────────────────────

export async function getStockValuation() {
  try {
    await requireAuth();

    const products = await prisma.product.findMany({
      where: { archived: false },
      select: {
        quantity: true,
        purchasePrice: true,
        karat: true,
        category: { select: { name: true } },
      },
    });

    // Group by category
    const byCategoryMap: Record<string, { totalValue: number; totalItems: number }> = {};
    // Group by karat
    const byKaratMap: Record<string, { totalValue: number; totalItems: number }> = {};

    for (const product of products) {
      const value = product.quantity * product.purchasePrice;
      const categoryName = product.category.name;

      if (!byCategoryMap[categoryName]) {
        byCategoryMap[categoryName] = { totalValue: 0, totalItems: 0 };
      }
      byCategoryMap[categoryName].totalValue += value;
      byCategoryMap[categoryName].totalItems += product.quantity;

      if (!byKaratMap[product.karat]) {
        byKaratMap[product.karat] = { totalValue: 0, totalItems: 0 };
      }
      byKaratMap[product.karat].totalValue += value;
      byKaratMap[product.karat].totalItems += product.quantity;
    }

    const byCategory = Object.entries(byCategoryMap)
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.totalValue - a.totalValue);

    const byKarat = Object.entries(byKaratMap)
      .map(([karat, data]) => ({ karat: karat as Karat, ...data }))
      .sort((a, b) => b.totalValue - a.totalValue);

    const totalValue = products.reduce(
      (sum, p) => sum + p.quantity * p.purchasePrice,
      0
    );

    return {
      success: true,
      data: {
        totalValue,
        byCategory,
        byKarat,
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport de valorisation" };
  }
}

// ─── getLowStockReport ─────────────────────────────

export async function getLowStockReport() {
  try {
    await requireAuth();

    const products = await prisma.product.findMany({
      where: {
        archived: false,
        quantity: { gt: 0 },
      },
      include: { category: true },
      orderBy: { quantity: "asc" },
    });

    const lowStockProducts = products.filter(
      (p) => p.quantity <= p.lowStockThreshold
    );

    return { success: true, data: lowStockProducts };
  } catch (error) {
    return { success: false, error: "Erreur lors de la génération du rapport de stock bas" };
  }
}
