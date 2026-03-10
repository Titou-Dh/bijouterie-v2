import { requireAuth } from "@/lib/auth-utils";
import { SettingsContent } from "./settings-content";

export const metadata = { title: "Parametres" };

export default async function SettingsPage() {
  const user = await requireAuth();

  return <SettingsContent user={user} />;
}
