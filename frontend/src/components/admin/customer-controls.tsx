"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { adminMutate } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { inputSm, Toggle, useConfirm } from "./controls";
import { Panel } from "./ui";
import { useMutation } from "./use-mutation";

export function CustomerControls({ id, isActive, notes }: { id: string; isActive: boolean; notes: string }) {
  const { busy, run } = useMutation();
  const [confirm, dialog] = useConfirm();
  const [text, setText] = useState(notes);
  const revalidate = [`/admin/customers/${id}`, "/admin/customers"];
  return (
    <Panel title="Account & notes">
      <Toggle
        checked={isActive}
        disabled={busy === "active"}
        label="Account enabled"
        description={isActive ? "The customer can sign in and place orders" : "Sign-in is blocked for this customer"}
        onChange={async (v) => {
          if (!v && !(await confirm({ title: "Disable this account?", body: "The customer won't be able to sign in until you enable it again.", confirmLabel: "Disable" }))) return;
          run("active", () => adminMutate(`/api/admin/customers/${id}`, "PATCH", { isActive: v }, revalidate), { success: v ? "Account enabled" : "Account disabled" });
        }}
      />
      <div className="mt-5">
        <label htmlFor="cust-notes" className="label">
          Internal notes
        </label>
        <textarea
          id="cust-notes"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Only visible to staff — preferences, issues, VIP status…"
          className={cn(inputSm, "!h-auto py-2.5")}
        />
        <div className="mt-2 flex justify-end">
          <Button size="sm" variant="outline" disabled={text === notes} loading={busy === "notes"} onClick={() => run("notes", () => adminMutate(`/api/admin/customers/${id}`, "PATCH", { notes: text }, revalidate), { success: "Notes saved" })}>
            <Save className="size-3.5" /> Save notes
          </Button>
        </div>
      </div>
      {dialog}
    </Panel>
  );
}
