"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { sendMessage } from "@/app/actions/store";
import { Button } from "@/components/ui/button";

/** Partner application. Arrives in Admin → Messages with the scheme in the subject line. */
export function PartnerForm({ scheme }: { scheme: "Distributor" | "Business Introducer" }) {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);

  const submit = (f: FormData) => {
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const about = get("about");
    if (about.length < 10) {
      toast.error("Tell us a little about yourself or your business (10+ characters)");
      return;
    }
    const details = [
      ["Company", get("company")],
      ["Country / territory", get("territory")],
      ["Sales channels", get("channel")],
    ]
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`);
    const lines = [`${scheme} application`, ...details, "", about];
    start(async () => {
      const res = await sendMessage({
        name: get("name"),
        email: get("email"),
        phone: get("phone"),
        subject: `${scheme} application${get("territory") ? ` — ${get("territory")}` : ""}`,
        message: lines.join("\n"),
      });
      if (res.ok) setSent(true);
      else toast.error(res.error);
    });
  };

  return (
    <div className="card relative overflow-hidden p-6 sm:p-10">
      <div aria-hidden className="spectrum absolute inset-x-0 top-0 h-1" />
      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="grid min-h-80 place-items-center text-center">
            <div>
              <CheckCircle2 className="mx-auto size-14 text-volt" />
              <h3 className="h-display mt-6 text-3xl">Application received</h3>
              <p className="mx-auto mt-3 max-w-sm text-mist">Thank you — our partnerships team will be in touch within two working days.</p>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" action={submit} exit={{ opacity: 0 }} className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h3 className="h-display text-3xl">Apply now</h3>
              <p className="mt-2 text-sm text-mist">Fill in the form and we&apos;ll contact you as soon as possible.</p>
            </div>
            <div>
              <label className="label" htmlFor="pf-name">Full name</label>
              <input id="pf-name" name="name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="pf-email">Email</label>
              <input id="pf-email" name="email" type="email" required autoComplete="email" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="pf-phone">Phone</label>
              <input id="pf-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="pf-company">Company (optional)</label>
              <input id="pf-company" name="company" maxLength={120} autoComplete="organization" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="pf-territory">Country / territory</label>
              <input id="pf-territory" name="territory" required maxLength={80} className="input" placeholder="e.g. United Kingdom" />
            </div>
            <div>
              <label className="label" htmlFor="pf-channel">How would you sell?</label>
              <select id="pf-channel" name="channel" className="input">
                {(scheme === "Distributor"
                  ? ["Retail stores", "Gyms & fitness centres", "Pharmacies", "Online / marketplaces", "Wholesale", "Other"]
                  : ["Personal network", "Gyms & coaches", "Healthcare professionals", "Corporate wellness", "Online / social media", "Other"]
                ).map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pf-about">About you or your business</label>
              <textarea id="pf-about" name="about" required rows={5} maxLength={4000} className="input" placeholder="Experience, existing customers, what you'd like to achieve…" />
            </div>
            <Button type="submit" size="lg" variant="spectrum" loading={pending} className="sm:col-span-2">
              <Send className="size-4" /> Submit application
            </Button>
            <p className="text-xs text-smoke sm:col-span-2">We&apos;ll only use your details to respond to this application.</p>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
