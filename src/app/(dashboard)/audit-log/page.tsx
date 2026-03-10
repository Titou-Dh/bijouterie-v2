import { requireAdmin } from "@/lib/auth-utils";
import { AuditLogContent } from "./audit-log-content";

export const metadata = { title: "Journal d'audit" };

export default async function AuditLogPage() {
  await requireAdmin();

  return <AuditLogContent />;
}
