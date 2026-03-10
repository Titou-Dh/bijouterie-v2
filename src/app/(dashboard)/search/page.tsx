import { requireAuth } from "@/lib/auth-utils";
import { SearchContent } from "./search-content";

export const metadata = { title: "Recherche" };

export default async function SearchPage() {
  const user = await requireAuth();

  return <SearchContent userRole={user.role} />;
}
