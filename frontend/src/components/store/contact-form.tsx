"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { sendMessage } from "@/app/actions/store";
import { Button } from "@/components/ui/button";

const SUBJECTS = ["Order enquiry", "Product advice", "Returns & refunds", "Wholesale", "Other"];

export function ContactForm() {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);

  const submit = (f: FormData) => {
    const data = {
      name: String(f.get("name") ?? "").trim(),
      email: String(f.get("email") ?? "").trim(),
      phone: String(f.get("phone") ?? "").trim(),
      subject: String(f.get("subject") ?? ""),
      message: String(f.get("message") ?? "").trim(),
    };
    if (data.message.length < 10) {
      toast.error("Please tell us a little more (10+ characters)");
      return;
    }
    start(async () => {
      const res = await sendMessage(data);
      if (res.ok) setSent(true);
      else toast.error(res.error);
    });
  };

  return (
    <div className="card relative overflow-hidden p-6 sm:p-10">
      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="grid min-h-96 place-items-center text-center">
            <div>
              <CheckCircle2 className="mx-auto size-14 text-volt" />
              <h2 className="h-display mt-6 text-3xl">Message sent</h2>
              <p className="mt-3 text-mist">Thanks — we&apos;ll get back to you shortly.</p>
              <Button variant="outline" className="mt-8" onClick={() => setSent(false)}>Send another</Button>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" action={submit} exit={{ opacity: 0 }} className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="c-name">Name</label>
              <input id="c-name" name="name" required minLength={2} maxLength={120} autoComplete="name" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="c-email">Email</label>
              <input id="c-email" name="email" type="email" required autoComplete="email" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="c-phone">Phone (optional)</label>
              <input id="c-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="c-subject">Topic</label>
              <select id="c-subject" name="subject" className="input">
                {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="c-msg">Message</label>
              <textarea id="c-msg" name="message" required rows={6} maxLength={5000} className="input" placeholder="How can we help?" />
            </div>
            <Button type="submit" size="lg" loading={pending} className="sm:col-span-2">
              <Send className="size-4" /> Send message
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
