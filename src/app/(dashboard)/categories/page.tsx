import { requireAdmin } from "@/lib/auth-utils";
import { getCategories } from "@/actions/categories";
import { CategoriesContent } from "./categories-content";

export const metadata = { title: "Catégories" };

export default async function CategoriesPage() {
  await requireAdmin();

  const result = await getCategories();

  return <CategoriesContent initialCategories={result.success ? result.data! : []} />;
}
