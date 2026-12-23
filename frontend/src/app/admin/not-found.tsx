import { ButtonLink } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-white/[0.06] bg-graphite/60 p-10 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h-display mt-2 text-3xl">Not found</h1>
      <p className="mt-2 text-sm text-mist">That record doesn&apos;t exist or was removed.</p>
      <ButtonLink href="/admin" size="sm" className="mt-6">Back to dashboard</ButtonLink>
    </div>
  );
}
