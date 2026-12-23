"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { CreditCard, Heart, LayoutGrid, LogOut, MapPin, Package, RotateCcw, UserRound } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutGrid },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/returns", label: "Returns", icon: RotateCcw },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/payments", label: "Payment methods", icon: CreditCard },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/profile", label: "Profile & security", icon: UserRound },
] as const;

export function AccountNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/account" ? pathname === "/account" : pathname.startsWith(href));

  return (
    <nav aria-label="Account" className="lg:sticky lg:top-28">
      <ul className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:rounded-3xl lg:border lg:border-white/[0.06] lg:bg-graphite lg:p-2.5">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition-colors lg:rounded-2xl lg:py-3",
                  active ? "text-night" : "text-mist hover:text-bone",
                  !active && "border border-white/[0.06] bg-graphite lg:border-transparent lg:bg-transparent lg:hover:bg-white/[0.04]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="account-nav-active"
                    className="absolute inset-0 rounded-full bg-bone lg:rounded-2xl"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
                <Icon className={cn("relative size-4 transition-transform group-hover:scale-110", active ? "text-flame" : "")} />
                <span className="relative">{label}</span>
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 lg:mt-2 lg:border-t lg:border-white/[0.06] lg:pt-2">
          <form action={logout}>
            <button
              type="submit"
              className="group flex w-full items-center gap-3 whitespace-nowrap rounded-full border border-white/[0.06] bg-graphite px-4 py-2.5 text-sm font-semibold text-smoke transition-colors hover:text-danger lg:rounded-2xl lg:border-transparent lg:bg-transparent lg:py-3 lg:hover:bg-danger/10"
            >
              <LogOut className="size-4 transition-transform group-hover:-translate-x-0.5" />
              Sign out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
