import { requireAdmin } from "@/lib/auth-utils";
import { getArchivedProducts } from "@/actions/inventory";
import { ArchiveList } from "./archive-list";

export const metadata = { title: "Produits archives" };

export default async function ArchivePage() {
  await requireAdmin();

  const result = await getArchivedProducts();
  const products = result.success && result.data ? result.data.products : [];

  return <ArchiveList products={products} />;
}
