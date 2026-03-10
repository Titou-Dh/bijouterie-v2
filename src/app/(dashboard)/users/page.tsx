import { requireAdmin } from "@/lib/auth-utils";
import { getUsers } from "@/actions/users";
import { UsersContent } from "./users-content";

export const metadata = { title: "Utilisateurs" };

export default async function UsersPage() {
  const currentUser = await requireAdmin();

  const result = await getUsers();

  return (
    <UsersContent
      initialUsers={result.success ? result.data! : []}
      currentUserId={currentUser.id!}
    />
  );
}
