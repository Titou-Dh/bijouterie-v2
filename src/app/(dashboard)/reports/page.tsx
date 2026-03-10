import { requireAdmin } from "@/lib/auth-utils";
import { ReportsContent } from "./reports-content";

export const metadata = { title: "Rapports" };

export default async function ReportsPage() {
  await requireAdmin();

  return <ReportsContent />;
}
