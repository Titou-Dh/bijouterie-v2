import { requireAuth } from "@/lib/auth-utils";
import { getCategories } from "@/actions/categories";
import { ProductForm } from "../product-form";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await requireAuth();

  const categoriesResult = await getCategories();
  const categories = categoriesResult.success && categoriesResult.data
    ? categoriesResult.data
    : [];

  return <ProductForm categories={categories} />;
}
