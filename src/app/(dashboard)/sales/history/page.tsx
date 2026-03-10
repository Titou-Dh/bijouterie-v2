import { requireAuth } from "@/lib/auth-utils";
import { getSales } from "@/actions/sales";
import { SalesHistory } from "./sales-history";

export const metadata = { title: "Historique des ventes" };

export default async function SalesHistoryPage() {
  const user = await requireAuth();

  const result = await getSales({ page: 1, pageSize: 20 });

  const initialData = result.success && result.data
    ? { success: true as const, data: result.data }
    : { success: false as const, error: "error" in result ? result.error : "Erreur inconnue" };

  return (
    <SalesHistory
      initialData={initialData}
      currentUserRole={user.role}
    />
  );
}
