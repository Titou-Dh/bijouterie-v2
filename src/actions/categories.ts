"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction } from "@/generated/prisma/client";
import { categorySchema } from "@/lib/validations";
import { requireAuth, requireAdmin } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";

// ─── getCategories ─────────────────────────────────

export async function getCategories() {
  try {
    await requireAuth();

    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { products: true } },
      },
      orderBy: { name: "asc" },
    });

    return { success: true, data: categories };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des catégories" };
  }
}

// ─── getCategory ───────────────────────────────────

export async function getCategory(id: string) {
  try {
    await requireAuth();

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      return { success: false, error: "Catégorie introuvable" };
    }

    return { success: true, data: category };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération de la catégorie" };
  }
}

// ─── createCategory ────────────────────────────────

export async function createCategory(data: unknown) {
  try {
    const user = await requireAdmin();

    const parsed = categorySchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const existing = await prisma.category.findUnique({
      where: { name: parsed.data.name },
    });

    if (existing) {
      return { success: false, error: "Une catégorie avec ce nom existe déjà" };
    }

    const category = await prisma.category.create({
      data: parsed.data,
    });

    await createAuditLog({
      action: AuditAction.CATEGORY_CREATED,
      entityType: "Category",
      entityId: category.id,
      details: { name: category.name },
      userId: user.id,
    });

    return { success: true, data: category };
  } catch (error) {
    return { success: false, error: "Erreur lors de la création de la catégorie" };
  }
}

// ─── updateCategory ────────────────────────────────

export async function updateCategory(id: string, data: unknown) {
  try {
    const user = await requireAdmin();

    const parsed = categorySchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Catégorie introuvable" };
    }

    // Check for duplicate name (excluding current category)
    const duplicate = await prisma.category.findFirst({
      where: { name: parsed.data.name, id: { not: id } },
    });

    if (duplicate) {
      return { success: false, error: "Une catégorie avec ce nom existe déjà" };
    }

    const category = await prisma.category.update({
      where: { id },
      data: parsed.data,
    });

    await createAuditLog({
      action: AuditAction.CATEGORY_UPDATED,
      entityType: "Category",
      entityId: category.id,
      details: { name: category.name },
      userId: user.id,
    });

    return { success: true, data: category };
  } catch (error) {
    return { success: false, error: "Erreur lors de la mise à jour de la catégorie" };
  }
}

// ─── deleteCategory ────────────────────────────────

export async function deleteCategory(id: string) {
  try {
    const user = await requireAdmin();

    const existing = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!existing) {
      return { success: false, error: "Catégorie introuvable" };
    }

    if (existing._count.products > 0) {
      return {
        success: false,
        error: `Impossible de supprimer cette catégorie car elle contient ${existing._count.products} produit(s)`,
      };
    }

    await prisma.category.delete({ where: { id } });

    await createAuditLog({
      action: AuditAction.CATEGORY_DELETED,
      entityType: "Category",
      entityId: id,
      details: { name: existing.name },
      userId: user.id,
    });

    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: "Erreur lors de la suppression de la catégorie" };
  }
}
