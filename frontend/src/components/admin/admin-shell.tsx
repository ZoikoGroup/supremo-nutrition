"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ChevronsLeft,
  ChevronDown,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { logout } from "@/app/actions/auth";
import { LogoMark, Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { ADMIN_NAV, hasPerm, isActive } from "./nav";

type ShellUser = { name: string; email: string; perms: string[]; roleLabel: string };

const COLLAPSE_KEY = "sn-admin-collapsed";
const subscribe = (cb: () => void) => {
  window.addEventListener("sn-admin-collapse", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("sn-admin-collapse", cb);
    window.removeEventListener("storage", cb);
  };
};
function setCollapsed(v: boolean) {
  localStorage.setItem(COLLAPSE_KEY, v ? "1" : "0");
  window.dispatchEvent(new Event("sn-admin-collapse"));
}

export function AdminShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(COLLAPSE_KEY) === "1",
    () => false,
  );

  const sections = ADMIN_NAV.map((s) => ({ ...s, items: s.items.filter((i) => hasPerm(user.perms, i.perm)) })).filter(
    (s) => s.items.length,
  );
  const current = ADMIN_NAV.flatMap((s) => s.items)
    .filter((i) => isActive(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <div
      className="flex min-h-dvh bg-night"
      style={{ "--admin-sidebar": collapsed ? "76px" : "264px" } as React.CSSProperties}
    >
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-white/[0.06] bg-coal/80 transition-[width] duration-300 ease-[var(--ease-snap)] lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        <div className={cn("flex h-16 items-center border-b border-white/[0.05]", collapsed ? "justify-center" : "px-5")}>
          <Link href="/admin" aria-label="Admin home" className="flex items-center gap-2">
            {collapsed ? <LogoMark className="h-7" /> : <Logo />}
          </Link>
          {!collapsed && (
            <span className="ml-auto rounded-full border border-flame/30 bg-flame/10 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.2em] text-flame">
              Admin
            </span>
          )}
        </div>
        <SidebarNav sections={sections} pathname={pathname} collapsed={collapsed} layoutId="nav-desktop" />
        <div className="border-t border-white/[0.05] p-3">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] text-smoke transition-colors hover:bg-white/5 hover:text-bone",
              collapsed && "justify-center px-0",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronsLeft className={cn("size-4 transition-transform duration-300", collapsed && "rotate-180")} />
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[284px] flex-col border-r border-white/10 bg-coal lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <div className="flex h-16 items-center justify-between border-b border-white/[0.05] px-5">
                <Logo />
                <button onClick={() => setMobileOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-white/5" aria-label="Close menu">
                  <X className="size-5" />
                </button>
              </div>
              <SidebarNav
                sections={sections}
                pathname={pathname}
                collapsed={false}
                layoutId="nav-mobile"
                onNavigate={() => setMobileOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 border-x-0 border-t-0 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="grid size-10 place-items-center rounded-xl border border-white/10 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <div className="hidden min-w-0 sm:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-smoke">Supremo admin</p>
            <p className="truncate font-display text-[15px] font-extrabold uppercase tracking-wide">
              {current?.label ?? "Admin"}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {hasPerm(user.perms, "orders") && <GlobalSearch />}
            <Link
              href="/"
              target="_blank"
              className="hidden h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-[13px] font-semibold text-mist transition-colors hover:border-white/25 hover:text-bone md:inline-flex"
            >
              View store <ExternalLink className="size-3.5" />
            </Link>
            <UserMenu user={user} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <Suspense>
        <DeniedNotice />
      </Suspense>
    </div>
  );
}

function SidebarNav({
  sections,
  pathname,
  collapsed,
  layoutId,
  onNavigate,
}: {
  sections: typeof ADMIN_NAV;
  pathname: string;
  collapsed: boolean;
  layoutId: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-none">
      {sections.map((s) => (
        <div key={s.title} className="mb-5">
          {collapsed ? (
            <div className="mx-auto mb-2 h-px w-6 bg-white/10" />
          ) : (
            <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.22em] text-smoke/80">{s.title}</p>
          )}
          <ul className="space-y-0.5">
            {s.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition-colors",
                      active ? "text-bone" : "text-smoke hover:text-bone",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={layoutId}
                        className="absolute inset-0 rounded-xl border border-white/[0.07] bg-gradient-to-r from-flame/[0.14] to-white/[0.03]"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      >
                        <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-flame shadow-[0_0_12px_rgba(255,91,31,.8)]" />
                      </motion.span>
                    )}
                    <Icon
                      className={cn(
                        "relative size-[18px] shrink-0 transition-colors",
                        active ? "text-flame" : "text-smoke group-hover:text-mist",
                      )}
                    />
                    {!collapsed && <span className="relative truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/input|textarea|select/i.test((e.target as HTMLElement).tagName))) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/admin/orders${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
        ref.current?.blur();
      }}
      className="relative"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-smoke" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search orders, emails…"
        aria-label="Search orders"
        className="h-10 w-40 rounded-xl border border-white/10 bg-coal/80 pl-9 pr-12 text-[13px] text-bone outline-none transition-all placeholder:text-smoke focus:w-56 focus:border-flame focus:ring-4 focus:ring-flame/15 sm:w-64 sm:focus:w-80"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-smoke sm:block">
        Ctrl K
      </kbd>
    </form>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const initials = user.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-xl border border-white/10 pl-1 pr-2 transition-colors hover:border-white/25"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="spectrum grid size-8 place-items-center rounded-lg text-[12px] font-black text-night">{initials}</span>
        <span className="hidden max-w-[120px] truncate text-[13px] font-semibold md:block">{user.name}</span>
        <ChevronDown className={cn("size-4 text-smoke transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 z-50 w-64 origin-top-right overflow-hidden rounded-2xl border border-white/10 bg-graphite shadow-2xl shadow-black/60"
          >
            <div className="border-b border-white/[0.06] p-4">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-[12px] text-smoke">{user.email}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-flame/10 px-2 py-0.5 text-[11px] font-semibold text-flame">
                <ShieldCheck className="size-3" /> {user.roleLabel}
              </p>
            </div>
            <div className="p-2">
              <Link
                href="/"
                target="_blank"
                className="flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] text-mist hover:bg-white/5 hover:text-bone"
              >
                <ExternalLink className="size-4" /> View store
              </Link>
              <form action={logout}>
                <button className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] text-danger hover:bg-danger/10">
                  <LogOut className="size-4" /> Sign out
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DeniedNotice() {
  const params = useSearchParams();
  const denied = params.get("denied");
  useEffect(() => {
    if (denied) toast.error(`You don't have the “${denied}” permission`, { description: "Ask a Super Admin to update your role." });
  }, [denied]);
  return null;
}
