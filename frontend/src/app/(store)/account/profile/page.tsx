import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { AvatarUploader } from "@/components/account/avatar-uploader";
import { PasswordForm, ProfileForm } from "@/components/account/profile-forms";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile & security" };

export default async function ProfilePage() {
  const user = await api<User>("/api/auth/me");
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Your details</p>
          <h2 className="h-display text-4xl sm:text-5xl">Profile & security</h2>
        </div>
        <p className="inline-flex items-center gap-2 text-xs text-smoke">
          <ShieldCheck className="size-4 text-volt" /> Member since {formatDate(user.createdAt, { month: "long", year: "numeric" })}
        </p>
      </div>
      <AvatarUploader name={user.name} avatar={user.avatar ?? null} />
      <ProfileForm user={user} />
      <PasswordForm />
    </div>
  );
}
