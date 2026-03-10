import { requireAuth } from "@/lib/auth-utils";
import { NewSaleForm } from "./new-sale-form";

export const metadata = { title: "Nouvelle vente" };

export default async function NewSalePage() {
  await requireAuth();

  return <NewSaleForm />;
}
