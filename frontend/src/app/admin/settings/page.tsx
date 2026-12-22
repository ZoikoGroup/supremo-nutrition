import { SettingsForm, type RawSettings } from "@/components/admin/settings-form";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Store settings" };

export default async function SettingsPage() {
  await requireAdmin("settings");
  const settings = await api<RawSettings>("/api/admin/settings");
  return <SettingsForm settings={settings} />;
}
