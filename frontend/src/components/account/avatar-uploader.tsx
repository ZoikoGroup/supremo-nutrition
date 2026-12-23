"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { removeAvatar, uploadAvatar } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

/** Profile photo: click or drop to upload (cropped to a square on the server), with a live preview. */
export function AvatarUploader({ name, avatar }: { name: string; avatar: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [current, setCurrent] = useState(avatar);
  const [over, setOver] = useState(false);
  const [pending, start] = useTransition();
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "S";
  const shown = preview ?? current;

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return void toast.error("Choose a JPG, PNG, WEBP or GIF photo");
    if (file.size > 8 * 1024 * 1024) return void toast.error("The photo must be 8 MB or smaller");
    const local = URL.createObjectURL(file);
    setPreview(local);
    start(async () => {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadAvatar(fd);
      URL.revokeObjectURL(local);
      setPreview(null);
      if (!res.ok) return void toast.error(res.error);
      setCurrent(res.avatar);
      toast.success("Profile photo updated");
      router.refresh();
    });
  };

  const remove = () =>
    start(async () => {
      const res = await removeAvatar();
      if (!res.ok) return void toast.error(res.error);
      setCurrent(null);
      toast.success("Profile photo removed");
      router.refresh();
    });

  return (
    <section className="card relative overflow-hidden p-5 sm:p-8">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
          disabled={pending}
          aria-label="Change profile photo"
          className="group relative size-28 shrink-0 rounded-full p-[3px] sm:size-32"
        >
          <span className="spectrum animate-spectrum absolute inset-0 rounded-full" aria-hidden />
          <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-coal font-display text-3xl font-black">
            {shown ? (
              <motion.img key={shown} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} src={shown} alt="" className="size-full object-cover" />
            ) : (
              initials
            )}
            <span
              className={`absolute inset-0 grid place-items-center bg-night/60 text-bone transition-opacity ${over || pending ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}
            >
              {pending ? <Loader2 className="size-7 animate-spin" /> : <Camera className="size-7" />}
            </span>
          </span>
        </button>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <h3 className="font-display text-xl font-black uppercase">Profile photo</h3>
          <p className="mt-1 text-sm text-mist">
            Shown on your account and in the site header. Square photos work best — we crop and resize it for you. JPG, PNG, WEBP or GIF up to 8 MB.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button type="button" size="sm" onClick={() => input.current?.click()} loading={pending && !!preview}>
              <Upload className="size-3.5" /> {current ? "Change photo" : "Upload photo"}
            </Button>
            {current && (
              <Button type="button" size="sm" variant="ghost" onClick={remove} disabled={pending}>
                <Trash2 className="size-3.5" /> Remove
              </Button>
            )}
          </div>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </section>
  );
}
