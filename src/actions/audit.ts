"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction } from "@/generated/prisma/client";
import { requireAuth } from "@/lib/auth-utils";

const DEFAULT_PAGE_SIZE = 20;

// ─── Types ─────────────────────────────────────────

interface AuditLogFilters {
  page?: number;
  pageSize?: number;
  action?: string;
  userId?: string;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
}

// ─── getAuditLogs ──────────────────────────────────

export async function getAuditLogs(filters: AuditLogFilters = {}) {
  try {
    await requireAuth();

    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      action,
      userId,
      entityType,
      dateFrom,
      dateTo,
    } = filters;

    const where: Record<string, unknown> = {};

    if (action) {
      where.action = action;
    }

    if (userId) {
      where.userId = userId;
    }

    if (entityType) {
      where.entityType = entityType;
    }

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

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, username: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      success: true,
      data: {
        logs,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des journaux d'audit" };
  }
}
