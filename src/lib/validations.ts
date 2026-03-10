import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Email invalide"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis"),
  newPassword: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, "Nom requis (min 2 caractères)"),
  email: z.string().email("Email invalide"),
  username: z.string().min(3, "Nom d'utilisateur requis (min 3 caractères)"),
});

export const userSchema = z.object({
  username: z.string().min(3, "Nom d'utilisateur requis (min 3 caractères)"),
  email: z.string().email("Email invalide"),
  name: z.string().min(2, "Nom requis"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").optional(),
  role: z.enum(["ADMIN", "USER"]),
  active: z.boolean(),
});

export const categorySchema = z.object({
  name: z.string().min(2, "Nom de catégorie requis"),
  description: z.string().optional(),
});

export const productSchema = z.object({
  serialNumber: z.string().min(1, "Numéro de série requis"),
  description: z.string().min(2, "Description requise"),
  quantity: z.number().int().min(0, "La quantité ne peut pas être négative"),
  purchasePrice: z.number().positive("Le prix d'achat doit être positif"),
  salePrice: z.number().positive("Le prix de vente doit être positif").optional().nullable(),
  weight: z.number().positive("Le poids doit être positif"),
  karat: z.enum(["K9", "K18"]),
  categoryId: z.string().min(1, "Catégorie requise"),
  lowStockThreshold: z.number().int().min(0),
  imageUrl: z.string().optional().nullable(),
});

export const saleItemSchema = z.object({
  productId: z.string().min(1, "Produit requis"),
  quantity: z.number().int().positive("La quantité doit être positive"),
  unitPrice: z.number().positive("Le prix unitaire doit être positif"),
});

export const createSaleSchema = z.object({
  items: z.array(saleItemSchema).min(1, "Au moins un article requis"),
});

export const damagedItemSchema = z.object({
  description: z.string().min(2, "Description requise"),
  quantity: z.number().int().positive("La quantité doit être positive"),
  purchasePrice: z.number().positive("Le prix d'achat doit être positif"),
  notes: z.string().optional(),
  date: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UserInput = z.infer<typeof userSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type SaleItemInput = z.infer<typeof saleItemSchema>;
export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type DamagedItemInput = z.infer<typeof damagedItemSchema>;
