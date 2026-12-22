"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Dices, KeyRound, Lock, Pencil, Plus, Search, ShieldCheck, Trash2, UserMinus, Users } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import { randomCode, relativeTime } from "@/lib/admin";
import type { AdminRole, AuditEntry, Staff } from "@/lib/types";
import { cn, formatDateTime, titleCase } from "@/lib/utils";
import { Drawer, Field, inputSm, Segmented, Toggle, useConfirm } from "./controls";
import { EmptyRow, PageHeader, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

type Perm = { key: string; label: string };
const REVALIDATE = ["/admin/staff"];

export function StaffManager({ staff, roles, permissions, audit, me }: { staff: Staff[]; roles: AdminRole[]; permissions: Perm[]; audit: AuditEntry[]; me: string }) {
  const [tab, setTab] = useState<"staff" | "roles" | "audit">("staff");
  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Staff & roles"
        description="Who can access the admin, and what each role is allowed to do."
        actions={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "staff", label: `Staff · ${staff.length}` },
              { value: "roles", label: `Roles · ${roles.length}` },
              { value: "audit", label: "Audit log" },
            ]}
          />
        }
      />
      {tab === "staff" && <StaffTab staff={staff} roles={roles} me={me} />}
      {tab === "roles" && <RolesTab roles={roles} permissions={permissions} />}
      {tab === "audit" && <AuditTab audit={audit} />}
    </div>
  );
}

/* ───────────── Staff ───────────── */
type StaffForm = { name: string; email: string; password: string; adminRoleId: string; isActive: boolean };

function StaffTab({ staff, roles, me }: { staff: Staff[]; roles: AdminRole[]; me: string }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<Staff | "new" | null>(null);
  const [f, setF] = useState<StaffForm>({ name: "", email: "", password: "", adminRoleId: "", isActive: true });
  const set = <K extends keyof StaffForm>(k: K, v: StaffForm[K]) => setF((s) => ({ ...s, [k]: v }));
  const defaultRole = roles.find((r) => !r.isSystem)?.id ?? roles[0]?.id ?? "";

  const open = (s: Staff | "new") => {
    setEditing(s);
    setF(
      s === "new"
        ? { name: "", email: "", password: randomCode("", 4) + "-" + randomCode("", 4).toLowerCase() + "7", adminRoleId: defaultRole, isActive: true }
        : { name: s.name, email: s.email, password: "", adminRoleId: s.adminRoleId ?? defaultRole, isActive: s.isActive },
    );
  };

  const save = () => {
    const isNew = editing === "new";
    if (f.name.trim().length < 2) return toast.error("Enter a name");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return toast.error("Enter a valid email");
    if ((isNew || f.password) && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)))
      return toast.error("Password needs 8+ characters with a letter and a number");
    if (!f.adminRoleId) return toast.error("Choose a role");
    const body = { name: f.name.trim(), email: f.email.trim(), password: f.password || null, adminRoleId: f.adminRoleId, isActive: f.isActive };
    run("save", () => (isNew ? adminMutate("/api/admin/staff", "POST", body, REVALIDATE) : adminMutate(`/api/admin/staff/${(editing as Staff).id}`, "PUT", body, REVALIDATE)), {
      success: isNew ? `${body.name} added — share the temporary password with them securely` : "Staff member saved",
      onSuccess: () => setEditing(null),
    });
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] p-4">
          <p className="flex items-center gap-2 text-[13px] text-smoke">
            <Users className="size-4" /> <span className="font-semibold text-bone">{staff.filter((s) => s.isActive).length}</span> active team members
          </p>
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> Add staff
          </Button>
        </div>
        <TableWrap>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Last login</Th>
              <Th>Added</Th>
              <Th>Status</Th>
              <Th align="right">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className={cn(rowClass, !s.isActive && "opacity-60")}>
                <Td>
                  <div className="flex items-center gap-3">
                    <span className="spectrum grid size-10 shrink-0 place-items-center rounded-xl text-[13px] font-black text-night">
                      {s.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {s.name} {s.id === me && <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-mist">You</span>}
                      </p>
                      <p className="truncate text-[12px] text-smoke">{s.email}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[12px] font-semibold">
                    <ShieldCheck className="size-3.5 text-flame" /> {s.roleName ?? "No role"}
                  </span>
                </Td>
                <Td className="text-mist">{relativeTime(s.lastLoginAt)}</Td>
                <Td className="whitespace-nowrap text-mist">{formatDateTime(s.createdAt)}</Td>
                <Td>
                  <StatusBadge status={s.isActive ? "DELIVERED" : "VOID"} label={s.isActive ? "Active" : "Deactivated"} />
                </Td>
                <Td align="right">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => open(s)} className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${s.name}`}>
                      <Pencil className="size-4" />
                    </button>
                    {s.id !== me && (
                      <button
                        onClick={async () => {
                          if (await confirm({ title: `Remove ${s.name}?`, body: "They lose admin access immediately. Their account is kept for the audit trail.", confirmLabel: "Remove" }))
                            run(s.id, () => adminMutate(`/api/admin/staff/${s.id}`, "DELETE", undefined, REVALIDATE), { success: `${s.name} removed from the team` });
                        }}
                        className="grid size-8 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                        aria-label={`Remove ${s.name}`}
                      >
                        <UserMinus className="size-4" />
                      </button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
            {!staff.length && <EmptyRow colSpan={6} title="No staff" />}
          </tbody>
        </TableWrap>
      </div>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Add staff member" : "Edit staff member"}
        description={editing === "new" ? "They sign in at /login with this email and temporary password." : undefined}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"}>
              {editing === "new" ? "Create account" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Full name" htmlFor="st-name">
            <input id="st-name" value={f.name} onChange={(e) => set("name", e.target.value)} className={inputSm} autoFocus />
          </Field>
          <Field label="Email" htmlFor="st-email">
            <input id="st-email" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} className={inputSm} />
          </Field>
          <Field label={editing === "new" ? "Temporary password" : "Reset password"} hint={editing === "new" ? "Share it securely; they can change it from their account." : "Leave blank to keep the current password."} htmlFor="st-pw">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-smoke" />
                <input id="st-pw" value={f.password} onChange={(e) => set("password", e.target.value)} className={cn(inputSm, "pl-9 font-mono")} autoComplete="new-password" />
              </div>
              <Button type="button" variant="outline" size="sm" className="!h-10 !rounded-xl" onClick={() => set("password", randomCode("", 5) + "-" + randomCode("", 5).toLowerCase() + "9")}>
                <Dices className="size-3.5" />
              </Button>
            </div>
          </Field>
          <Field label="Role">
            <div className="space-y-2">
              {roles.map((r) => (
                <label
                  key={r.id}
                  className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors", f.adminRoleId === r.id ? "border-flame/50 bg-flame/[0.06]" : "border-white/[0.07] hover:border-white/15")}
                >
                  <input type="radio" name="role" checked={f.adminRoleId === r.id} onChange={() => set("adminRoleId", r.id)} className="mt-1 accent-[var(--color-flame)]" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {r.name} {r.isSystem && <Lock className="size-3 text-smoke" />}
                    </span>
                    <span className="block text-[12px] text-smoke">{r.description}</span>
                    <span className="mt-1 block text-[11.5px] text-mist">{r.permissions.includes("*") ? "All permissions" : r.permissions.map(titleCase).join(" · ")}</span>
                  </span>
                </label>
              ))}
            </div>
          </Field>
          <Toggle checked={f.isActive} onChange={(v) => set("isActive", v)} label="Active" description="Deactivated staff can't sign in" />
        </div>
      </Drawer>
      {dialog}
    </>
  );
}

/* ───────────── Roles ───────────── */
function RolesTab({ roles, permissions }: { roles: AdminRole[]; permissions: Perm[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState<AdminRole | "new" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [perms, setPerms] = useState<string[]>([]);
  const has = (r: AdminRole, p: string) => r.permissions.includes("*") || r.permissions.includes(p);

  const open = (r: AdminRole | "new") => {
    setEditing(r);
    setName(r === "new" ? "" : r.name);
    setDescription(r === "new" ? "" : (r.description ?? ""));
    setPerms(r === "new" ? ["dashboard"] : r.permissions);
  };
  const save = () => {
    if (name.trim().length < 2) return toast.error("Name the role");
    const body = { name: name.trim(), description: description.trim() || null, permissions: perms };
    const isNew = editing === "new";
    run("save", () => (isNew ? adminMutate("/api/admin/roles", "POST", body, REVALIDATE) : adminMutate(`/api/admin/roles/${(editing as AdminRole).id}`, "PUT", body, REVALIDATE)), {
      success: isNew ? "Role created" : "Role saved — changes apply at each member's next sign-in",
      onSuccess: () => setEditing(null),
    });
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] p-4">
          <p className="text-[13px] text-smoke">Permission matrix</p>
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="size-4" /> New role
          </Button>
        </div>
        <TableWrap>
          <thead>
            <tr>
              <Th>Permission</Th>
              {roles.map((r) => (
                <Th key={r.id} align="center" className="min-w-[130px] normal-case tracking-normal">
                  <div className="flex flex-col items-center gap-1">
                    <span className="flex items-center gap-1 font-sans text-[12.5px] font-bold text-bone">
                      {r.name} {r.isSystem && <Lock className="size-3 text-smoke" />}
                    </span>
                    <span className="font-sans text-[11px] text-smoke">{r.userCount} member{r.userCount === 1 ? "" : "s"}</span>
                    {!r.isSystem && (
                      <span className="flex gap-0.5">
                        <button onClick={() => open(r)} className="grid size-7 place-items-center rounded-lg text-smoke hover:bg-white/5 hover:text-bone" aria-label={`Edit ${r.name}`}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          disabled={busy === r.id}
                          onClick={async () => {
                            if (await confirm({ title: `Delete role ${r.name}?`, body: r.userCount ? "Move its members to another role first." : "This can't be undone." }))
                              run(r.id, () => adminMutate(`/api/admin/roles/${r.id}`, "DELETE", undefined, REVALIDATE), { success: "Role deleted" });
                          }}
                          className="grid size-7 place-items-center rounded-lg text-smoke hover:bg-danger/10 hover:text-danger"
                          aria-label={`Delete ${r.name}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </span>
                    )}
                  </div>
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p.key} className={rowClass}>
                <Td>
                  <p className="font-semibold">{titleCase(p.key)}</p>
                  <p className="text-[12px] text-smoke">{p.label}</p>
                </Td>
                {roles.map((r) => (
                  <Td key={r.id} align="center">
                    {has(r, p.key) ? (
                      <span className="mx-auto grid size-6 place-items-center rounded-full bg-success/15 text-success">
                        <Check className="size-3.5" />
                      </span>
                    ) : (
                      <span className="mx-auto block size-1.5 rounded-full bg-white/15" />
                    )}
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </div>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New role" : `Edit ${name}`}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"}>
              Save role
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Role name" htmlFor="rl-name">
            <input id="rl-name" value={name} onChange={(e) => setName(e.target.value)} className={inputSm} autoFocus />
          </Field>
          <Field label="Description" htmlFor="rl-desc">
            <input id="rl-desc" value={description} onChange={(e) => setDescription(e.target.value)} className={inputSm} />
          </Field>
          <Field label="Permissions" aside={<button type="button" className="font-semibold text-flame" onClick={() => setPerms(perms.length === permissions.length ? [] : permissions.map((p) => p.key))}>{perms.length === permissions.length ? "Clear all" : "Select all"}</button>}>
            <div className="grid gap-2 sm:grid-cols-2">
              {permissions.map((p) => {
                const on = perms.includes(p.key);
                return (
                  <label key={p.key} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors", on ? "border-flame/50 bg-flame/[0.06]" : "border-white/[0.07] hover:border-white/15")}>
                    <input type="checkbox" checked={on} onChange={(e) => setPerms(e.target.checked ? [...perms, p.key] : perms.filter((x) => x !== p.key))} className="mt-1 size-4 shrink-0 accent-[var(--color-flame)]" />
                    <span>
                      <span className="block text-[13.5px] font-semibold">{titleCase(p.key)}</span>
                      <span className="block text-[12px] text-smoke">{p.label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </Field>
        </div>
      </Drawer>
      {dialog}
    </>
  );
}

/* ───────────── Audit ───────────── */
function AuditTab({ audit }: { audit: AuditEntry[] }) {
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState("");
  const entities = useMemo(() => [...new Set(audit.map((a) => a.entity))].sort(), [audit]);
  const rows = audit.filter(
    (a) => (!entity || a.entity === entity) && (!q || `${a.userName} ${a.action} ${a.entity} ${a.entityId ?? ""} ${a.summary ?? ""}`.toLowerCase().includes(q.toLowerCase())),
  );
  const tone = (action: string) =>
    /delete|remove|disable|refund|cancel/.test(action) ? "CANCELLED" : /create|approve|publish|enable/.test(action) ? "DELIVERED" : "CONFIRMED";
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
      <div className="flex flex-col gap-3 border-b border-white/[0.05] p-4 sm:flex-row sm:items-center">
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-smoke" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by person, action, record…" className="input !h-10 !rounded-xl pl-9 !text-[13.5px]" />
        </div>
        <select value={entity} onChange={(e) => setEntity(e.target.value)} className="input !h-10 !w-auto !rounded-xl !text-[13px]" aria-label="Filter by record type">
          <option value="">All records</option>
          {entities.map((e) => (
            <option key={e} value={e}>
              {titleCase(e)}
            </option>
          ))}
        </select>
        <p className="text-[12.5px] text-smoke sm:ml-auto">{rows.length} entries</p>
      </div>
      <TableWrap maxHeight="70vh">
        <thead>
          <tr>
            <Th>When</Th>
            <Th>Who</Th>
            <Th>Action</Th>
            <Th>Record</Th>
            <Th>Details</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className={rowClass}>
              <Td className="whitespace-nowrap text-mist">{formatDateTime(a.createdAt)}</Td>
              <Td className="font-semibold">{a.userName}</Td>
              <Td>
                <StatusBadge status={tone(a.action)} label={titleCase(a.action)} />
              </Td>
              <Td>
                <span className="text-mist">{titleCase(a.entity)}</span>
                {a.entityId && <span className="ml-1.5 font-mono text-[11px] text-smoke">{a.entityId.length > 14 ? `${a.entityId.slice(0, 8)}…` : a.entityId}</span>}
              </Td>
              <Td className="max-w-[360px] truncate text-mist">{a.summary ?? "—"}</Td>
            </tr>
          ))}
          {!rows.length && <EmptyRow colSpan={5} title="No audit entries" body="Admin changes are recorded here." />}
        </tbody>
      </TableWrap>
    </div>
  );
}
