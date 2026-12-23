import { EmailsManager } from "@/components/admin/emails-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { EmailLogEntry } from "@/lib/types";

export const metadata = { title: "Emails" };

export default async function EmailsPage() {
  const session = await requireAdmin("settings");
  const [templates, log] = await Promise.all([
    api<{ key: string; subject: string }[]>("/api/admin/emails/templates"),
    api<EmailLogEntry[]>("/api/admin/emails/log"),
  ]);
  return <EmailsManager templates={templates} log={log} myEmail={session.email} />;
}
