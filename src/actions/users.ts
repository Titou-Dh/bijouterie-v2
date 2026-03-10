"use server";

import { prisma } from "@/lib/prisma";
import { AuditAction } from "@/generated/prisma/client";
import { userSchema, changePasswordSchema, updateProfileSchema } from "@/lib/validations";
import { requireAuth, requireAdmin } from "@/lib/auth-utils";
import { createAuditLog } from "@/lib/audit";
import bcrypt from "bcryptjs";

// ─── getUsers ──────────────────────────────────────

export async function getUsers() {
  try {
    await requireAdmin();

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        active: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { sales: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, data: users };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération des utilisateurs" };
  }
}

// ─── getUser ───────────────────────────────────────

export async function getUser(id: string) {
  try {
    await requireAdmin();

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        active: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { sales: true } },
      },
    });

    if (!user) {
      return { success: false, error: "Utilisateur introuvable" };
    }

    return { success: true, data: user };
  } catch (error) {
    return { success: false, error: "Erreur lors de la récupération de l'utilisateur" };
  }
}

// ─── createUser ────────────────────────────────────

export async function createUser(data: unknown) {
  try {
    const currentUser = await requireAdmin();

    const parsed = userSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { password, ...userData } = parsed.data;

    if (!password) {
      return { success: false, error: "Le mot de passe est requis pour la création" };
    }

    // Check for existing username or email
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username: userData.username }, { email: userData.email }],
      },
    });

    if (existingUser) {
      if (existingUser.username === userData.username) {
        return { success: false, error: "Ce nom d'utilisateur est déjà pris" };
      }
      return { success: false, error: "Cet email est déjà utilisé" };
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        ...userData,
        hashedPassword,
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    await createAuditLog({
      action: AuditAction.USER_CREATED,
      entityType: "User",
      entityId: user.id,
      details: { username: user.username, role: user.role },
      userId: currentUser.id,
    });

    return { success: true, data: user };
  } catch (error) {
    return { success: false, error: "Erreur lors de la création de l'utilisateur" };
  }
}

// ─── updateUser ────────────────────────────────────

export async function updateUser(id: string, data: unknown) {
  try {
    const currentUser = await requireAdmin();

    const parsed = userSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Utilisateur introuvable" };
    }

    const { password, ...userData } = parsed.data;

    // Check for duplicate username or email (excluding current user)
    const duplicate = await prisma.user.findFirst({
      where: {
        OR: [{ username: userData.username }, { email: userData.email }],
        id: { not: id },
      },
    });

    if (duplicate) {
      if (duplicate.username === userData.username) {
        return { success: false, error: "Ce nom d'utilisateur est déjà pris" };
      }
      return { success: false, error: "Cet email est déjà utilisé" };
    }

    const updateData: Record<string, unknown> = { ...userData };

    if (password) {
      updateData.hashedPassword = await bcrypt.hash(password, 12);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        active: true,
        updatedAt: true,
      },
    });

    await createAuditLog({
      action: AuditAction.USER_UPDATED,
      entityType: "User",
      entityId: user.id,
      details: { username: user.username, passwordChanged: !!password },
      userId: currentUser.id,
    });

    return { success: true, data: user };
  } catch (error) {
    return { success: false, error: "Erreur lors de la mise à jour de l'utilisateur" };
  }
}

// ─── deleteUser ────────────────────────────────────

export async function deleteUser(id: string) {
  try {
    const currentUser = await requireAdmin();

    if (currentUser.id === id) {
      return { success: false, error: "Vous ne pouvez pas supprimer votre propre compte" };
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, error: "Utilisateur introuvable" };
    }

    await prisma.user.delete({ where: { id } });

    await createAuditLog({
      action: AuditAction.USER_DELETED,
      entityType: "User",
      entityId: id,
      details: { username: existing.username, email: existing.email },
      userId: currentUser.id,
    });

    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: "Erreur lors de la suppression de l'utilisateur" };
  }
}

// ─── updateProfile ─────────────────────────────────

export async function updateProfile(data: unknown) {
  try {
    const currentUser = await requireAuth();

    const parsed = updateProfileSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { name, email, username } = parsed.data;

    // Check for duplicate username or email (excluding self)
    const duplicate = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
        id: { not: currentUser.id! },
      },
    });

    if (duplicate) {
      if (duplicate.username === username) {
        return { success: false, error: "Ce nom d'utilisateur est déjà pris" };
      }
      return { success: false, error: "Cet email est déjà utilisé" };
    }

    const user = await prisma.user.update({
      where: { id: currentUser.id! },
      data: { name, email, username },
      select: { id: true, name: true, email: true, username: true, role: true },
    });

    await createAuditLog({
      action: AuditAction.USER_UPDATED,
      entityType: "User",
      entityId: user.id,
      details: { profileUpdated: true },
      userId: user.id,
    });

    return { success: true, data: user };
  } catch (error) {
    return { success: false, error: "Erreur lors de la mise à jour du profil" };
  }
}

// ─── changePassword ────────────────────────────────

export async function changePassword(data: unknown) {
  try {
    const currentUser = await requireAuth();

    const parsed = changePasswordSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { currentPassword, newPassword } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id! },
      select: { id: true, hashedPassword: true },
    });

    if (!user) {
      return { success: false, error: "Utilisateur introuvable" };
    }

    const isValid = await bcrypt.compare(currentPassword, user.hashedPassword);
    if (!isValid) {
      return { success: false, error: "Mot de passe actuel incorrect" };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: { hashedPassword },
    });

    await createAuditLog({
      action: AuditAction.PASSWORD_CHANGED,
      entityType: "User",
      entityId: user.id,
      userId: user.id,
    });

    return { success: true, data: null };
  } catch (error) {
    return { success: false, error: "Erreur lors du changement de mot de passe" };
  }
}
