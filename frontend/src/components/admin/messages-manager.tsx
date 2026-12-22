"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCheck, Download, Inbox, Mail, MailOpen, Phone, Reply, Search, Trash2, Users } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/misc";
import { downloadText, relativeTime, toCsv } from "@/lib/admin";
import type { Message } from "@/lib/types";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import { Segmented, useConfirm } from "./controls";
import { EmptyRow, PageHeader, rowClass, TableWrap, Td, Th } from "./ui";
import { useMutation } from "./use-mutation";

type Sub = { id: string; email: string; createdAt: string };
const REVALIDATE = ["/admin/messages", "/admin"];

export function MessagesManager({ messages, subscribers }: { messages: Message[]; subscribers: Sub[] }) {
  const [tab, setTab] = useState<"inbox" | "subscribers">("inbox");
  const newCount = messages.filter((m) => m.status === "NEW").length;
  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Messages"
        description="Contact-form enquiries and newsletter subscribers."
        actions={
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "inbox", label: `Inbox${newCount ? ` · ${newCount} new` : ""}` },
              { value: "subscribers", label: `Subscribers · ${subscribers.length}` },
            ]}
          />
        }
      />
      {tab === "inbox" ? <InboxView messages={messages} /> : <Subscribers subscribers={subscribers} />}
    </div>
  );
}

function InboxView({ messages }: { messages: Message[] }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [filter, setFilter] = useState<"ALL" | Message["status"]>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(messages[0]?.id ?? null);
  const list = filter === "ALL" ? messages : messages.filter((m) => m.status === filter);
  const selected = messages.find((m) => m.id === selectedId) ?? null;

  const setStatus = (m: Message, status: Message["status"], quiet = false) =>
    run(`${m.id}${status}`, () => adminMutate(`/api/admin/messages/${m.id}`, "PATCH", { status }, REVALIDATE), { success: quiet ? undefined : `Marked ${status.toLowerCase()}` });

  const open = (m: Message) => {
    setSelectedId(m.id);
    if (m.status === "NEW") setStatus(m, "READ", true);
  };

  return (
    <div className="grid overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70 lg:h-[calc(100dvh-220px)] lg:min-h-[520px] lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col border-b border-white/[0.06] lg:border-b-0 lg:border-r">
        <div className="border-b border-white/[0.05] p-3">
          <Segmented
            value={filter}
            onChange={setFilter}
            className="w-full [&>button]:flex-1"
            options={[
              { value: "ALL", label: "All" },
              { value: "NEW", label: "New" },
              { value: "READ", label: "Read" },
              { value: "RESOLVED", label: "Resolved" },
            ]}
          />
        </div>
        <ul className="max-h-[50dvh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
          {list.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => open(m)}
                className={cn(
                  "relative flex w-full flex-col gap-1 border-b border-white/[0.04] px-4 py-3 text-left transition-colors",
                  selectedId === m.id ? "bg-white/[0.05]" : "hover:bg-white/[0.025]",
                )}
              >
                {selectedId === m.id && <motion.span layoutId="msg-active" className="absolute inset-y-0 left-0 w-[3px] bg-flame" />}
                <span className="flex items-center justify-between gap-2">
                  <span className={cn("truncate text-[13.5px]", m.status === "NEW" ? "font-bold text-bone" : "font-semibold text-mist")}>
                    {m.status === "NEW" && <span className="mr-1.5 inline-block size-2 rounded-full bg-flame align-middle" />}
                    {m.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-smoke">{relativeTime(m.createdAt)}</span>
                </span>
                <span className="truncate text-[12.5px] font-semibold text-mist">{m.subject || "(no subject)"}</span>
                <span className="line-clamp-1 text-[12px] text-smoke">{m.message}</span>
              </button>
            </li>
          ))}
          {!list.length && (
            <li className="flex flex-col items-center py-16 text-center text-smoke">
              <Inbox className="mb-2 size-6" />
              <span className="text-sm">Nothing here</span>
            </li>
          )}
        </ul>
      </div>
      <div className="min-h-0 overflow-y-auto">
        <AnimatePresence mode="wait">
          {selected ? (
            <motion.div key={selected.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <StatusBadge status={selected.status} />
                  <h2 className="mt-3 font-display text-2xl font-extrabold">{selected.subject || "(no subject)"}</h2>
                  <p className="mt-1 text-[13px] text-mist">
                    <span className="font-semibold text-bone">{selected.name}</span> · {selected.email}
                    {selected.phone && <> · {selected.phone}</>}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-smoke">{formatDateTime(selected.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.status !== "RESOLVED" ? (
                    <Button size="sm" variant="outline" loading={busy === `${selected.id}RESOLVED`} onClick={() => setStatus(selected, "RESOLVED")}>
                      <CheckCheck className="size-3.5" /> Resolve
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setStatus(selected, "NEW")}>
                      <Mail className="size-3.5" /> Reopen
                    </Button>
                  )}
                  {selected.status === "READ" && (
                    <Button size="sm" variant="ghost" onClick={() => setStatus(selected, "NEW")}>
                      <MailOpen className="size-3.5" /> Mark unread
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="hover:!text-danger"
                    aria-label="Delete message"
                    onClick={async () => {
                      if (await confirm({ title: "Delete this message?", body: "It will be permanently removed." }))
                        run(`del${selected.id}`, () => adminMutate(`/api/admin/messages/${selected.id}`, "DELETE", undefined, REVALIDATE), {
                          success: "Message deleted",
                          onSuccess: () => setSelectedId(null),
                        });
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
              <div className="mt-6 whitespace-pre-line rounded-2xl border border-white/[0.06] bg-coal/60 p-5 text-[14px] leading-relaxed text-mist">{selected.message}</div>
              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject || "Your message to Supremo Nutrition"}`)}&body=${encodeURIComponent(`Hi ${selected.name.split(" ")[0]},\n\n\n\n— Supremo Nutrition\n\n> ${selected.message.split("\n").join("\n> ")}`)}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-flame px-6 text-xs font-bold uppercase tracking-[0.08em] text-night transition-all hover:bg-flame-soft"
                >
                  <Reply className="size-4" /> Reply by email
                </a>
                {selected.phone && (
                  <a href={`tel:${selected.phone}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-6 text-xs font-bold uppercase tracking-[0.08em] hover:bg-white/5">
                    <Phone className="size-4" /> Call
                  </a>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="grid h-full min-h-[300px] place-items-center text-center text-smoke">
              <div>
                <Mail className="mx-auto mb-2 size-7" />
                <p className="text-sm">Select a message to read it</p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
      {dialog}
    </div>
  );
}

function Subscribers({ subscribers }: { subscribers: Sub[] }) {
  const [q, setQ] = useState("");
  const rows = useMemo(() => subscribers.filter((s) => s.email.toLowerCase().includes(q.toLowerCase())), [subscribers, q]);
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-graphite/70">
      <div className="flex flex-col gap-3 border-b border-white/[0.05] p-4 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2 text-[13px] text-smoke">
          <Users className="size-4" /> <span className="font-semibold tabular-nums text-bone">{subscribers.length}</span> subscribers
        </p>
        <div className="relative sm:ml-auto sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-smoke" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter emails…" className="input !h-10 !rounded-xl pl-9 !text-[13.5px]" />
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={!subscribers.length}
          onClick={() => downloadText(`supremo-subscribers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv([["Email", "Subscribed"], ...subscribers.map((s) => [s.email, s.createdAt])]))}
        >
          <Download className="size-3.5" /> Download CSV
        </Button>
      </div>
      <TableWrap maxHeight="65vh" className="[&_table]:min-w-[420px]">
        <thead>
          <tr>
            <Th>Email</Th>
            <Th>Subscribed</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id} className={rowClass}>
              <Td>
                <a href={`mailto:${s.email}`} className="font-semibold hover:text-flame">
                  {s.email}
                </a>
              </Td>
              <Td className="text-mist">{formatDate(s.createdAt)}</Td>
            </tr>
          ))}
          {!rows.length && <EmptyRow colSpan={2} title="No subscribers" body="Newsletter sign-ups from the storefront appear here." />}
        </tbody>
      </TableWrap>
    </div>
  );
}
