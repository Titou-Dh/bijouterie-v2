"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction, Karat } from "@/generated/prisma/client";
import { createSaleSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

const DEFAULT_PAGE_SIZE = 20;

// ─── Types ─────────────────────────────────────────

interface SaleFilters {
  page?: number;
  pageSize?: number;
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  categoryName?: string;
  karat?: Karat;
}

interface SalesStatsDateRange {
  dateFrom?: string;
  dateTo?: string;
}

// ─── createSale ────────────────────────────────────

export async function createSale(data: unknown) {
  try {
    const user = await requireAuth();

    const parsed = createSaleSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { items } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const saleItems: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
        serialNumber: string;
        description: string;
        karat: Karat;
        weight: number;
        categoryName: string;
      }> = [];

      let totalAmount = 0;
      const productsToArchive: string[] = [];

      for (const item of items) {
        // 1. Validate product exists and is not archived
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { category: true },
        });

        if (!product) {
          throw new Error(`Produit introuvable: ${item.productId}`);
        }

        if (product.archived) {
          throw new Error(`Le produit "${product.description}" est archivé et ne peut pas être vendu`);
        }

        // 2. Check stock >= requested quantity
        if (product.quantity < item.quantity) {
          throw new Error(
            `Stock insuffisant pour "${product.description}" (disponible: ${product.quantity}, demandé: ${item.quantity})`
          );
        }

        // 3. Deduct stock from product
        const newQuantity = product.quantity - item.quantity;
        await tx.product.update({
          where: { id: product.id },
          data: { quantity: newQuantity },
        });

        // 4. Create SaleItem data with snapshot
        const itemTotalPrice = item.unitPrice * item.quantity;
        saleItems.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: itemTotalPrice,
          serialNumber: product.serialNumber,
          description: product.description,
          karat: product.karat,
          weight: product.weight,
          categoryName: product.category.name,
        });

        totalAmount += itemTotalPrice;

        // 5. If product quantity becomes 0, mark for auto-archive
        if (newQuantity === 0) {
          productsToArchive.push(product.id);
        }
      }

      // 5. Auto-archive products with 0 quantity
      for (const productId of productsToArchive) {
        await tx.product.update({
          where: { id: productId },
          data: { archived: true, archivedAt: new Date() },
        });
      }

      // 6-7. Create Sale record with items
      const sale = await tx.sale.create({
        data: {
          totalAmount,
          userId: user.id!,
          items: {
            create: saleItems,
          },
        },
        include: {
          user: { select: { id: true, name: true, username: true } },
          items: true,
        },
      });

      return sale;
    });

    // 8. Create audit log
    await createAuditLog({
      action: AuditAction.SALE_CREATED,
      entityType: "Sale",
      entityId: result.id,
      details: {
        totalAmount: result.totalAmount,
        itemCount: result.items.length,
      },
      userId: user.id,
    });

    return { success: true, data: result };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de la création de la vente";
    return { success: false, error: message };
  }
}

// ─── getSales ──────────────────────────────────────

export async function getSales(filters: SaleFilters = {}) {
  try {
    await requireAuth();

    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      dateFrom,
      dateTo,
      userId,
      categoryName,
      karat,
    } = filters;

    const where: Record<string, unknown> = {};

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) {
        (where.createdAt as Record<string, unknown>).gte = new Date(dateFrom);
      }
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, unknown>).lte = endDate;
      }
    }

    if (userId) {
      where.userId = userId;
    }

    if (categoryName || karat) {
      where.items = {
        some: {
          ...(categoryName ? { categoryName: { contains: categoryName, mode: "insensitive" } } : {}),
          ...(karat ? { karat } : {}),
        },
      };
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, username: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.sale.count({ where }),
    ]);

    return {
      success: true,
      data: {
        sales,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des ventes" };
  }
}

// ─── getSale ───────────────────────────────────────

export async function getSale(id: string) {
  try {
    await requireAuth();

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, username: true, email: true } },
        items: {
          include: {
            product: { select: { id: true, serialNumber: true, imageUrl: true } },
          },
        },
      },
    });

    if (!sale) {
      return { success: false, error: "Vente introuvable" };
    }

    return { success: true, data: sale };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération de la vente" };
  }
}

// ─── getTodaySales ─────────────────────────────────

export async function getTodaySales(userId?: string) {
  try {
    await requireAuth();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const where: Record<string, unknown> = {
      createdAt: { gte: today, lt: tomorrow },
    };

    if (userId) {
      where.userId = userId;
    }

    const sales = await prisma.sale.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, username: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: sales };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des ventes du jour" };
  }
}

// ─── getSalesStats ─────────────────────────────────

export async function getSalesStats(dateRange?: SalesStatsDateRange) {
  try {
    await requireAuth();

    const where: Record<string, unknown> = {};

    if (dateRange?.dateFrom || dateRange?.dateTo) {
      where.createdAt = {};
      if (dateRange.dateFrom) {
        (where.createdAt as Record<string, unknown>).gte = new Date(dateRange.dateFrom);
      }
      if (dateRange.dateTo) {
        const endDate = new Date(dateRange.dateTo);
        endDate.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, unknown>).lte = endDate;
      }
    }

    const [salesAggregate, itemsAggregate] = await Promise.all([
      prisma.sale.aggregate({
        where,
        _sum: { totalAmount: true },
        _count: true,
      }),
      prisma.saleItem.aggregate({
        where: where.createdAt ? { sale: { createdAt: where.createdAt as object } } : {},
        _sum: { quantity: true },
      }),
    ]);

    return {
      success: true,
      data: {
        totalRevenue: salesAggregate._sum.totalAmount ?? 0,
        totalSales: salesAggregate._count,
        totalItemsSold: itemsAggregate._sum.quantity ?? 0,
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des statistiques" };
  }
}
