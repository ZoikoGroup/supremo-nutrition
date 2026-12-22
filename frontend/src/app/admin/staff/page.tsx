import { StaffManager } from "@/components/admin/staff-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { AdminRole, AuditEntry, Staff } from "@/lib/types";

export const metadata = { title: "Staff & roles" };

export default async function StaffPage() {
  const session = await requireAdmin("staff");
  const [staff, roles, permissions, audit] = await Promise.all([
    api<Staff[]>("/api/admin/staff"),
    api<AdminRole[]>("/api/admin/roles"),
    api<{ key: string; label: string }[]>("/api/admin/permissions"),
    api<AuditEntry[]>("/api/admin/audit", { query: { limit: 300 } }),
  ]);
  return <StaffManager staff={staff} roles={roles} permissions={permissions} audit={audit} me={session.sub} />;
}
