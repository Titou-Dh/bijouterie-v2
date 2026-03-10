"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, RefreshCw, Save, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { productSchema, type ProductInput } from "@/lib/validations";
import { generateSerialNumber } from "@/lib/utils";
import { createProduct, updateProduct } from "@/actions/inventory";

interface Product {
  id: string;
  serialNumber: string;
  description: string;
  quantity: number;
  purchasePrice: number;
  salePrice: number | null;
  weight: number;
  karat: string;
  imageUrl: string | null;
  lowStockThreshold: number;
  categoryId: string;
}

interface Category {
  id: string;
  name: string;
}

interface ProductFormProps {
  product?: Product;
  categories: Category[];
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!product;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: product
      ? {
          serialNumber: product.serialNumber,
          description: product.description,
          quantity: product.quantity,
          purchasePrice: product.purchasePrice,
          salePrice: product.salePrice,
          weight: product.weight,
          karat: product.karat as "K9" | "K18",
          categoryId: product.categoryId,
          lowStockThreshold: product.lowStockThreshold,
          imageUrl: product.imageUrl,
        }
      : {
          serialNumber: "",
          description: "",
          quantity: 0,
          purchasePrice: 0,
          salePrice: null,
          weight: 0,
          karat: "K18",
          categoryId: "",
          lowStockThreshold: 5,
          imageUrl: null,
        },
  });

  const handleGenerateSerial = () => {
    const serial = generateSerialNumber();
    setValue("serialNumber", serial);
  };

  const onSubmit = async (data: ProductInput) => {
    setIsSubmitting(true);
    try {
      let result;
      if (isEditing) {
        result = await updateProduct(product.id, data);
      } else {
        result = await createProduct(data);
      }

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(
          isEditing
            ? "Produit modifie avec succes"
            : "Produit cree avec succes"
        );
        router.push("/inventory");
      }
    } catch {
      toast.error("Une erreur est survenue");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={isEditing ? "Modifier le produit" : "Nouveau produit"}
        description={
          isEditing
            ? `Modification de ${product.serialNumber}`
            : "Ajoutez un nouveau produit a votre inventaire"
        }
      >
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Link>
      </PageHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Identification */}
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold mb-4">Identification</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Numero de serie <span className="text-destructive">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  {...register("serialNumber")}
                  className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="BIJ-XXXX-XXXX"
                />
                <button
                  type="button"
                  onClick={handleGenerateSerial}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-accent transition-colors"
                  title="Generer automatiquement"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              {errors.serialNumber && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.serialNumber.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Categorie <span className="text-destructive">*</span>
              </label>
              <select
                {...register("categoryId")}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Selectionner une categorie</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.categoryId.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1.5">
                Description <span className="text-destructive">*</span>
              </label>
              <input
                {...register("description")}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Bague en or 18 carats avec diamant..."
              />
              {errors.description && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Caracteristiques */}
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold mb-4">Caracteristiques</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Carat <span className="text-destructive">*</span>
              </label>
              <select
                {...register("karat")}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="K9">9 carats</option>
                <option value="K18">18 carats</option>
              </select>
              {errors.karat && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.karat.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Poids (grammes) <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                {...register("weight", { valueAsNumber: true })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="0.00"
              />
              {errors.weight && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.weight.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                URL de l&apos;image
              </label>
              <input
                {...register("imageUrl")}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="https://..."
              />
              {errors.imageUrl && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.imageUrl.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Stock et tarification */}
        <div className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold mb-4">Stock et tarification</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Quantite <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                {...register("quantity", { valueAsNumber: true })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="0"
                min="0"
              />
              {errors.quantity && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Seuil d&apos;alerte stock
              </label>
              <input
                type="number"
                {...register("lowStockThreshold", { valueAsNumber: true })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="5"
                min="0"
              />
              {errors.lowStockThreshold && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.lowStockThreshold.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Prix d&apos;achat (TND) <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                {...register("purchasePrice", { valueAsNumber: true })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="0.00"
              />
              {errors.purchasePrice && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.purchasePrice.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Prix de vente (TND)
              </label>
              <input
                type="number"
                step="0.01"
                {...register("salePrice", { valueAsNumber: true })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="0.00"
              />
              {errors.salePrice && (
                <p className="mt-1 text-sm text-destructive">
                  {errors.salePrice.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Link
            href="/inventory"
            className="rounded-lg border px-6 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isSubmitting
              ? "Enregistrement..."
              : isEditing
              ? "Enregistrer les modifications"
              : "Creer le produit"}
          </button>
        </div>
      </form>
    </div>
  );
}
