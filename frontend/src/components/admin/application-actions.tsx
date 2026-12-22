"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Trash2 } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { useConfirm } from "@/components/admin/controls";
import { useMutation } from "@/components/admin/use-mutation";
import { Button } from "@/components/ui/button";
import type { PartnerApplication } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUSES: { value: PartnerApplication["status"]; label: string; hint: string; tone: string }[] = [
  { value: "NEW", label: "New", hint: "Not looked at yet", tone: "border-flame text-flame" },
  { value: "REVIEWING", label: "Reviewing", hint: "In conversation", tone: "border-sun text-sun" },
  { value: "APPROVED", label: "Approved", hint: "Onboarding as a partner", tone: "border-success text-success" },
  { value: "DECLINED", label: "Declined", hint: "Not a fit right now", tone: "border-danger text-danger" },
];

export function ApplicationActions({ application: a }: { application: PartnerApplication }) {
  const router = useRouter();
  const { run, busy } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [note, setNote] = useState(a.adminNote ?? "");
  const path = `/api/admin/applications/${a.id}`;
  const paths = ["/admin/applications", `/admin/applications/${a.id}`];

  const setStatus = (status: PartnerApplication["status"]) =>
    run("status", () => adminMutate(path, "PATCH", { status }, paths), { success: "Status updated" });

  const remove = async () => {
    if (!(await confirm({ title: "Delete this application?", body: `${a.companyName} (${a.reference}) will be removed permanently.`, confirmLabel: "Delete", tone: "danger" }))) return;
    await run("delete", () => adminMutate(path, "DELETE", undefined, paths), {
      success: "Application deleted",
      refresh: false,
      onSuccess: () => router.push("/admin/applications"),
    });
  };

  const subject = encodeURIComponent(`Your Supremo Nutrition distributor application (${a.reference})`);

  return (
    <aside className="grid gap-5 xl:sticky xl:top-24">
      <section className="rounded-2xl border border-white/[0.06] bg-graphite/70 p-5">
        <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">Status</h2>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              disabled={busy === "status"}
              onClick={() => s.value !== a.status && setStatus(s.value)}
              aria-pressed={a.status === s.value}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-60",
                a.status === s.value ? cn("bg-white/[0.04]", s.tone) : "border-white/10 text-mist hover:border-white/25 hover:text-bone",
              )}
            >
              <span className="block text-[13px] font-bold">{s.label}</span>
              <span className="block text-[11px] text-smoke">{s.hint}</span>
            </button>
          ))}
        </div>
        <a
          href={`mailto:${a.email || a.companyEmail}?subject=${subject}`}
          className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-bone px-4 py-2.5 text-[13px] font-bold text-night transition-transform hover:-translate-y-0.5"
        >
          <Mail className="size-4" /> Email {a.contactPerson.split(" ")[0]}
        </a>
      </section>

      <section className="rounded-2xl border border-white/[0.06] bg-graphite/70 p-5">
        <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">Internal note</h2>
        <p className="mt-0.5 text-[12.5px] text-smoke">Only visible to staff.</p>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={5} maxLength={5000} className="input mt-3 !text-[13.5px]" placeholder="Call notes, agreed terms, territory…" />
        <Button
          size="sm"
          className="mt-3 w-full"
          loading={busy === "note"}
          disabled={note === (a.adminNote ?? "")}
          onClick={() => run("note", () => adminMutate(path, "PATCH", { adminNote: note }, paths), { success: "Note saved" })}
        >
          Save note
        </Button>
      </section>

      <button type="button" onClick={remove} disabled={busy === "delete"} className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 px-4 py-2.5 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10">
        <Trash2 className="size-4" /> Delete application
      </button>
      {dialog}
    </aside>
  );
}
