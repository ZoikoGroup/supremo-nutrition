import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | Supremo Nutrition" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireAdmin();
  const perms = session.perms ?? [];
  const roleLabel = perms.includes("*") ? "Super Admin" : `Staff · ${perms.length} permission${perms.length === 1 ? "" : "s"}`;
  return (
    <AdminShell user={{ name: session.name, email: session.email, perms, roleLabel }}>{children}</AdminShell>
  );
}
