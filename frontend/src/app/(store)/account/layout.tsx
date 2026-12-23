import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "My account", template: "%s | My account | Supremo Nutrition" },
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();
  const first = session.name.trim().split(/\s+/)[0] || "athlete";
  const initials = session.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <div className="pb-24">
      {/* header band */}
      <section className="stage noise relative overflow-hidden border-b border-white/[0.06]" style={{ ["--stage" as string]: "var(--color-flame)" }}>
        <span className="spectrum absolute inset-x-0 bottom-0 h-px opacity-60" aria-hidden />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-24 hidden select-none font-display text-[14rem] font-black uppercase leading-none text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.05)] md:block"
        >
          Supremo
        </div>
        <div className="container-x relative flex items-center gap-5 py-10 sm:py-14">
          <div className="spectrum-border relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-coal font-display text-xl font-black sm:size-20 sm:text-2xl">
            {session.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- profile photo from the API's uploads
              <img src={session.avatar} alt="" className="size-full rounded-[inherit] object-cover" />
            ) : (
              initials || "S"
            )}
          </div>
          <div className="min-w-0">
            <p className="eyebrow mb-2">My account</p>
            <h1 className="h-display truncate text-4xl sm:text-6xl">
              Hi, <span className="spectrum-text">{first}</span>
            </h1>
            <p className="mt-2 truncate text-sm text-mist">{session.email}</p>
          </div>
        </div>
      </section>

      <div className="container-x mt-6 grid gap-8 lg:mt-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
        <aside>
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
