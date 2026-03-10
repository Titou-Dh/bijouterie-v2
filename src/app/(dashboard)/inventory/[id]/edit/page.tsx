import { requireAuth } from "@/lib/auth-utils";
import { getProduct } from "@/actions/inventory";
import { getCategories } from "@/actions/categories";
import { notFound } from "next/navigation";
import { ProductForm } from "../../product-form";

export const metadata = { title: "Modifier le produit" };

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  await requireAuth();

  const { id } = await params;
  const [productResult, categoriesResult] = await Promise.all([
    getProduct(id),
    getCategories(),
  ]);

  if (!productResult.success || !productResult.data) {
    notFound();
  }

  const categories = categoriesResult.success && categoriesResult.data
    ? categoriesResult.data
    : [];

  return <ProductForm product={productResult.data} categories={categories} />;
}
