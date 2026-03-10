"use server";

import { prisma } from "@/lib/prisma";
import { Karat, AuditAction } from "@/generated/prisma/client";
import { productSchema } from "@/lib/validations";
import { requireAuth, requireAdmin } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

const DEFAULT_PAGE_SIZE = 20;

// ─── Types ─────────────────────────────────────────

interface ProductFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  karat?: Karat;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

interface ArchivedProductFilters {
  page?: number;
  pageSize?: number;
  search?: string;
}

// ─── getProducts ───────────────────────────────────

export async function getProducts(filters: ProductFilters = {}) {
  try {
    await requireAuth();

    const {
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
      search,
      categoryId,
      karat,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    const where: Record<string, unknown> = { archived: false };

    if (search) {
      where.OR = [
        { serialNumber: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (karat) {
      where.karat = karat;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      success: true,
      data: {
        products,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des produits" };
  }
}

// ─── getProduct ────────────────────────────────────

export async function getProduct(id: string) {
  try {
    await requireAuth();

    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) {
      return { success: false, error: "Produit introuvable" };
    }

    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération du produit" };
  }
}

// ─── searchProductBySerial ─────────────────────────

export async function searchProductBySerial(serial: string) {
  try {
    await requireAuth();

    const products = await prisma.product.findMany({
      where: {
        serialNumber: { contains: serial, mode: "insensitive" },
        archived: false,
        quantity: { gt: 0 },
      },
      include: { category: true },
      take: 10,
    });

    return { success: true, data: products };
  } catch (error) {
    return { success: false, error: "Erreur lors de la recherche" };
  }
}

// ─── createProduct ─────────────────────────────────

export async function createProduct(data: unknown) {
  try {
    const user = await requireAuth();

    const parsed = productSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const product = await prisma.product.create({
      data: parsed.data,
      include: { category: true },
    });

    await createAuditLog({
      action: AuditAction.PRODUCT_CREATED,
      entityType: "Product",
      entityId: product.id,
      details: { serialNumber: product.serialNumber, description: product.description },
      userId: user.id,
    });

    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: "Erreur lors de la création du produit" };
  }
}

// ─── updateProduct ─────────────────────────────────

export async function updateProduct(id: string, data: unknown) {
  try {
    const user = await requireAuth();

    const parsed = productSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Produit introuvable" };
    }

    const product = await prisma.product.update({
      where: { id },
      data: parsed.data,
      include: { category: true },
    });

    await createAuditLog({
      action: AuditAction.PRODUCT_UPDATED,
      entityType: "Product",
      entityId: product.id,
      details: { serialNumber: product.serialNumber },
      userId: user.id,
    });

    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: "Erreur lors de la mise à jour du produit" };
  }
}

// ─── deleteProduct ─────────────────────────────────

export async function deleteProduct(id: string) {
  try {
    const user = await requireAdmin();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Produit introuvable" };
    }

    await prisma.product.delete({ where: { id } });

    await createAuditLog({
      action: AuditAction.PRODUCT_DELETED,
      entityType: "Product",
      entityId: id,
      details: { serialNumber: existing.serialNumber, description: existing.description },
      userId: user.id,
    });

    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: "Erreur lors de la suppression du produit" };
  }
}

// ─── archiveProduct ────────────────────────────────

export async function archiveProduct(id: string) {
  try {
    const user = await requireAuth();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Produit introuvable" };
    }

    const product = await prisma.product.update({
      where: { id },
      data: { archived: true, archivedAt: new Date() },
      include: { category: true },
    });

    await createAuditLog({
      action: AuditAction.PRODUCT_ARCHIVED,
      entityType: "Product",
      entityId: product.id,
      details: { serialNumber: product.serialNumber },
      userId: user.id,
    });

    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: "Erreur lors de l'archivage du produit" };
  }
}

// ─── unarchiveProduct ──────────────────────────────

export async function unarchiveProduct(id: string) {
  try {
    const user = await requireAuth();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Produit introuvable" };
    }

    const product = await prisma.product.update({
      where: { id },
      data: { archived: false, archivedAt: null },
      include: { category: true },
    });

    await createAuditLog({
      action: AuditAction.PRODUCT_UNARCHIVED,
      entityType: "Product",
      entityId: product.id,
      details: { serialNumber: product.serialNumber },
      userId: user.id,
    });

    return { success: true, data: product };
  } catch (error) {
    return { success: false, error: "Erreur lors du désarchivage du produit" };
  }
}

// ─── getArchivedProducts ───────────────────────────

export async function getArchivedProducts(filters: ArchivedProductFilters = {}) {
  try {
    await requireAuth();

    const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search } = filters;

    const where: Record<string, unknown> = { archived: true };

    if (search) {
      where.OR = [
        { serialNumber: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { archivedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      success: true,
      data: {
        products,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des produits archivés" };
  }
}

// ─── getLowStockProducts ───────────────────────────

export async function getLowStockProducts() {
  try {
    await requireAuth();

    // Prisma cannot compare two columns directly, so we fetch and filter in application code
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
    return { success: false, error: "Erreur lors de la récupération des produits en stock bas" };
  }
}

// ─── getInventoryStats ─────────────────────────────

export async function getInventoryStats() {
  try {
    await requireAuth();

    const [activeProducts, categories] = await Promise.all([
      prisma.product.findMany({
        where: { archived: false },
        select: { quantity: true, purchasePrice: true, lowStockThreshold: true },
      }),
      prisma.category.count(),
    ]);

    const totalProducts = activeProducts.length;
    const totalValue = activeProducts.reduce(
      (sum, p) => sum + p.quantity * p.purchasePrice,
      0
    );
    const lowStockCount = activeProducts.filter(
      (p) => p.quantity > 0 && p.quantity <= p.lowStockThreshold
    ).length;

    return {
      success: true,
      data: {
        totalProducts,
        totalValue,
        lowStockCount,
        totalCategories: categories,
      },
    };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des statistiques" };
  }
}
