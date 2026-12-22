"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Mail, Monitor, Send, Smartphone } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import type { EmailLogEntry } from "@/lib/types";
import { cn, formatDateTime, titleCase } from "@/lib/utils";
import { Segmented } from "./controls";
import { EmptyRow, PageHeader, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

const TONE: Record<string, string> = { SENT: "DELIVERED", FAILED: "FAILED", QUEUED: "PENDING", LOGGED: "CONFIRMED", SKIPPED: "VOID" };

export function EmailsManager({ templates, log, myEmail }: { templates: { key: string; subject: string }[]; log: EmailLogEntry[]; myEmail: string }) {
  const { busy, run } = useMutation();
  const [key, setKey] = useState(templates[0]?.key ?? "");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [loading, setLoading] = useState(false);
  const current = templates.find((t) => t.key === key);
  const sent = log.filter((l) => l.status === "SENT").length;
  const failed = log.filter((l) => l.status === "FAILED").length;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Emails" description="Preview the transactional emails customers receive and check delivery." />
      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="self-start rounded-2xl border border-white/[0.06] bg-graphite/70 p-2">
          <p className="px-3 pb-2 pt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-smoke">Templates</p>
          <ul className="space-y-0.5">
            {templates.map((t) => (
              <li key={t.key}>
                <button
                  onClick={() => {
                    if (t.key !== key) {
                      setLoading(true);
                      setKey(t.key);
                    }
                  }}
                  className={cn("flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", key === t.key ? "bg-white/[0.06]" : "hover:bg-white/[0.03]")}
                >
                  <Mail className={cn("mt-0.5 size-4 shrink-0", key === t.key ? "text-flame" : "text-smoke")} />
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-semibold">{titleCase(t.key)}</span>
                    <span className="block truncate text-[11.5px] text-smoke">{t.subject}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-smoke">Subject</p>
              <p className="truncate font-semibold">{current?.subject}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                value={device}
                onChange={setDevice}
                options={[
                  { value: "desktop", label: <Monitor className="size-4" aria-label="Desktop" /> },
                  { value: "mobile", label: <Smartphone className="size-4" aria-label="Mobile" /> },
                ]}
              />
              <a href={`/admin/emails/preview/${key}`} target="_blank" className="grid size-9 place-items-center rounded-full border border-white/15 text-mist hover:bg-white/5" aria-label="Open in new tab">
                <ExternalLink className="size-4" />
              </a>
              <Button
                size="sm"
                loading={busy === "test"}
                onClick={() => run("test", () => adminMutate(`/api/admin/emails/test/${key}`, "POST", undefined, ["/admin/emails"]), { success: `Test email sent to ${myEmail}` })}
              >
                <Send className="size-3.5" /> Send test to me
              </Button>
            </div>
          </header>
          <div className="relative grid place-items-center bg-[repeating-conic-gradient(#15151b_0_25%,#121217_0_50%)] bg-[length:24px_24px] p-4 sm:p-6">
            {loading && (
              <div className="absolute inset-0 z-10 grid place-items-center">
                <Loader2 className="size-6 animate-spin text-flame" />
              </div>
            )}
            {key && (
              <iframe
                key={key}
                src={`/admin/emails/preview/${key}`}
                title={`${titleCase(key)} preview`}
                sandbox=""
                onLoad={() => setLoading(false)}
                className={cn("h-[680px] rounded-xl bg-white shadow-2xl shadow-black/50 transition-[width] duration-500", device === "desktop" ? "w-full max-w-[720px]" : "w-[375px]", loading && "opacity-40")}
              />
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-4">
          <div>
            <h2 className="font-display text-[15px] font-extrabold uppercase tracking-wide">Delivery log</h2>
            <p className="text-[12.5px] text-smoke">Last 200 emails</p>
          </div>
          <div className="flex gap-4 text-[12.5px] text-smoke">
            <span>
              <span className="font-semibold tabular-nums text-success">{sent}</span> sent
            </span>
            <span>
              <span className="font-semibold tabular-nums text-danger">{failed}</span> failed
            </span>
          </div>
        </header>
        <TableWrap maxHeight="60vh">
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>To</Th>
              <Th>Subject</Th>
              <Th>Template</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {log.map((l) => (
              <tr key={l.id} className={rowClass}>
                <Td className="whitespace-nowrap text-mist">{formatDateTime(l.createdAt)}</Td>
                <Td className="max-w-[220px] truncate">{l.to}</Td>
                <Td className="max-w-[320px] truncate text-mist">{l.subject}</Td>
                <Td className="font-mono text-[11.5px] text-smoke">{l.template}</Td>
                <Td>
                  <StatusBadge status={TONE[l.status] ?? l.status} label={titleCase(l.status)} />
                  {l.error && (
                    <p className="mt-1 max-w-[260px] truncate text-[11px] text-danger" title={l.error}>
                      {l.error}
                    </p>
                  )}
                </Td>
              </tr>
            ))}
            {!log.length && <EmptyRow colSpan={5} title="No emails yet" body="Order, account and return emails will be logged here." />}
          </tbody>
        </TableWrap>
      </section>
    </div>
  );
}
