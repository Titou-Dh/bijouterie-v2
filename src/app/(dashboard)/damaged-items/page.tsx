import { requireAdmin } from "@/lib/auth-utils";
import { getDamagedItems, getDamagedItemStats } from "@/actions/damaged-items";
import { getUsers } from "@/actions/users";
import { DamagedItemsContent } from "./damaged-items-content";

export const metadata = { title: "Articles endommages" };

export default async function DamagedItemsPage() {
  await requireAdmin();

  const [itemsResult, statsResult, usersResult] = await Promise.all([
    getDamagedItems(),
    getDamagedItemStats(),
    getUsers(),
  ]);

  return (
    <DamagedItemsContent
      initialItems={
        itemsResult.success && itemsResult.data
          ? itemsResult.data.items
          : []
      }
      initialStats={
        statsResult.success && statsResult.data
          ? statsResult.data
          : { totalCount: 0, totalQuantity: 0, totalValue: 0 }
      }
      users={usersResult.success && usersResult.data ? usersResult.data : []}
    />
  );
}
