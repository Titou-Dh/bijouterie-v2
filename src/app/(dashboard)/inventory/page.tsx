import { requireAuth } from "@/lib/auth-utils";
import { getProducts } from "@/actions/inventory";
import { getCategories } from "@/actions/categories";
import { InventoryList } from "./inventory-list";

export const metadata = { title: "Inventaire" };

export default async function InventoryPage() {
  await requireAuth();

  const [productsResult, categoriesResult] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const products = productsResult.success && productsResult.data
    ? productsResult.data.products
    : [];

  const categories = categoriesResult.success && categoriesResult.data
    ? categoriesResult.data
    : [];

  return <InventoryList products={products} categories={categories} />;
}
