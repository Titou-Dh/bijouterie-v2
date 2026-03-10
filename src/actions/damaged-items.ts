"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction } from "@/generated/prisma/client";
import { damagedItemSchema } from "@/lib/validations";
import { requireAuth } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

const DEFAULT_PAGE_SIZE = 20;

// ─── Types ─────────────────────────────────────────

interface DamagedItemFilters {
  page?: number;
  pageSize?: number;
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
}

interface DamagedItemStatsDateRange {
  dateFrom?: string;
  dateTo?: string;
}

// ─── getDamagedItems ───────────────────────────────

export async function getDamagedItems(filters: DamagedItemFilters = {}) {
  try {
    await requireAuth();

    const { page = 1, pageSize = DEFAULT_PAGE_SIZE, dateFrom, dateTo, userId } = filters;

    const where: Record<string, unknown> = {};

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) {
        (where.date as Record<string, unknown>).gte = new Date(dateFrom);
      }
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        (where.date as Record<string, unknown>).lte = endDate;
      }
    }

    if (userId) {
      where.userId = userId;
    }

    const [items, total] = await Promise.all([
      prisma.damagedItem.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, username: true } },
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.damagedItem.count({ where }),
    ]);

    return {
      success: true,
      data: {
        items,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des articles endommagés" };
  }
}

// ─── createDamagedItem ─────────────────────────────

export async function createDamagedItem(data: unknown) {
  try {
    const user = await requireAuth();

    const parsed = damagedItemSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { date, ...itemData } = parsed.data;

    const damagedItem = await prisma.damagedItem.create({
      data: {
        ...itemData,
        date: date ? new Date(date) : new Date(),
        userId: user.id!,
      },
      include: {
        user: { select: { id: true, name: true, username: true } },
      },
    });

    await createAuditLog({
      action: AuditAction.DAMAGED_ITEM_CREATED,
      entityType: "DamagedItem",
      entityId: damagedItem.id,
      details: {
        description: damagedItem.description,
        quantity: damagedItem.quantity,
        purchasePrice: damagedItem.purchasePrice,
      },
      userId: user.id,
    });

    return { success: true, data: damagedItem };
  } catch (error) {
    return { success: false, error: "Erreur lors de la création de l'article endommagé" };
  }
}

// ─── getDamagedItemStats ───────────────────────────

export async function getDamagedItemStats(dateRange?: DamagedItemStatsDateRange) {
  try {
    await requireAuth();

    const where: Record<string, unknown> = {};

    if (dateRange?.dateFrom || dateRange?.dateTo) {
      where.date = {};
      if (dateRange.dateFrom) {
        (where.date as Record<string, unknown>).gte = new Date(dateRange.dateFrom);
      }
      if (dateRange.dateTo) {
        const endDate = new Date(dateRange.dateTo);
        endDate.setHours(23, 59, 59, 999);
        (where.date as Record<string, unknown>).lte = endDate;
      }
    }

    const aggregate = await prisma.damagedItem.aggregate({
      where,
      _count: true,
      _sum: {
        purchasePrice: true,
        quantity: true,
      },
    });

    return {
      success: true,
      data: {
        totalCount: aggregate._count,
        totalQuantity: aggregate._sum.quantity ?? 0,
        totalValue: aggregate._sum.purchasePrice ?? 0,
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des statistiques" };
  }
}
