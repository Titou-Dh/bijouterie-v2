import { requireAuth } from "@/lib/auth-utils";
import { getProduct } from "@/actions/inventory";
import { notFound } from "next/navigation";
import { ProductDetail } from "./product-detail";

export const metadata = { title: "Detail du produit" };

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  await requireAuth();

  const { id } = await params;
  const result = await getProduct(id);

  if (!result.success || !result.data) {
    notFound();
  }

  return <ProductDetail product={result.data} />;
}
