"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { ArrowRight, ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ProductImage } from "@/components/ui/product-image";
import { cartCount, useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import type { NavMenus } from "@/lib/queries";
import type { Category, Goal } from "@/lib/types";
import { CollectionMenu, MenuShell, OffersMenu, type MenuKey } from "./nav-menus";
import { SearchOverlay } from "./search-overlay";

type Props = {
  categories: Category[];
  goals: Goal[];
  menus: NavMenus;
  user: { name: string; role: string; avatar?: string | null } | null;
};

export function Header({ categories, goals, menus, user }: Props) {
  const pathname = usePathname();
  const mounted = useMounted();
  const items = useCart((s) => s.items);
  const bump = useCart((s) => s.bump);
  const setOpen = useCart((s) => s.setOpen);
  const saved = useWishlist((s) => s.ids.length);
  const count = mounted ? cartCount(items) : 0;

  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const mega = menu !== null;
  const [search, setSearch] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 240 && y > prev && !mega);
  });

  // close menus on navigation (adjusting state during render, not in an effect)
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenu(null);
    setMobile(false);
    setSearch(false);
  }

  // "/" or Ctrl/Cmd+K opens search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]");
      if (e.key === "Escape") setMenu(null);
      if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const links: { label: string; href: string; menu?: MenuKey }[] = [
    { label: "Shop", href: "/shop", menu: "shop" },
    { label: "Performance", href: "/shop?category=sports-performance", menu: "performance" },
    { label: "Men", href: "/shop?category=mens-health", menu: "men" },
    { label: "Women", href: "/shop?category=womens-health", menu: "women" },
    { label: "Offers", href: "/offers", menu: "offers" },
    { label: "Journal", href: "/blog" },
  ];
  const collection = menus.collections.find((c) => c.key === menu);

  return (
    <>
      <motion.header
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-40"
        onMouseLeave={() => setMenu(null)}
      >
        <div
          className={cn(
            "border-b transition-colors duration-500",
            scrolled || mega ? "glass border-white/10" : "border-transparent bg-night",
          )}
        >
          <div className="container-x flex h-16 items-center gap-4 lg:h-20">
            <button
              className="-ml-2 grid size-10 place-items-center rounded-full text-bone hover:bg-white/5 lg:hidden"
              onClick={() => setMobile(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </button>

            <Link href="/" className="shrink-0" aria-label="Supremo Nutrition home">
              <Logo />
            </Link>

            <nav className="ml-8 hidden items-center gap-0.5 lg:flex" aria-label="Main">
              {links.map((l) => {
                const open = !!l.menu && menu === l.menu;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onMouseEnter={() => setMenu(l.menu ?? null)}
                    onFocus={() => setMenu(l.menu ?? null)}
                    aria-expanded={l.menu ? open : undefined}
                    aria-controls={l.menu ? `menu-${l.menu}` : undefined}
                    className={cn(
                      "relative flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors",
                      open ? "bg-white/10 text-bone" : "text-mist hover:text-bone",
                      l.menu === "offers" && !open && "text-sun hover:text-sun",
                    )}
                  >
                    {l.label}
                    {l.menu && <ChevronDown className={cn("size-3.5 opacity-60 transition-transform duration-300", open && "rotate-180")} />}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-1" onMouseEnter={() => setMenu(null)}>
              <button
                onClick={() => setSearch(true)}
                className="hidden h-10 items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] pl-4 pr-2 text-[13px] text-smoke transition-colors hover:border-white/20 hover:text-mist md:flex"
              >
                <Search className="size-4" />
                <span className="w-36 text-left">Search products…</span>
                <kbd className="rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[10px]">/</kbd>
              </button>
              <IconButton label="Search" className="md:hidden" onClick={() => setSearch(true)}>
                <Search className="size-5" />
              </IconButton>
              <IconLink href="/wishlist" label="Wishlist" count={mounted ? saved : 0} className="hidden sm:grid">
                <Heart className="size-5" />
              </IconLink>
              <IconLink href={user ? (user.role === "STAFF" ? "/admin" : "/account") : "/login"} label="Account">
                {user?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- tiny avatar from the API's uploads
                  <img src={user.avatar} alt="" className="size-7 rounded-full object-cover ring-2 ring-white/80" />
                ) : user ? (
                  <span className="grid size-7 place-items-center rounded-full bg-bone font-display text-xs font-black text-night">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <User className="size-5" />
                )}
              </IconLink>
              <button
                onClick={() => setOpen(true)}
                className="relative ml-1 flex h-10 items-center gap-2 rounded-full bg-bone pl-3.5 pr-4 text-night transition-transform hover:scale-[1.03] active:scale-95"
                aria-label={`Bag, ${count} items`}
              >
                <ShoppingBag className="size-[18px]" />
                <motion.span
                  key={bump}
                  initial={{ scale: bump ? 1.5 : 1 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 15 }}
                  className="font-display text-sm font-black tabular-nums"
                >
                  {count}
                </motion.span>
              </button>
            </div>
          </div>
          <div className={cn("spectrum h-px transition-opacity duration-500", scrolled ? "opacity-60" : "opacity-0")} />
        </div>

        <AnimatePresence mode="wait">
          {menu === "shop" && (
            <MenuShell key="shop" id="menu-shop"><MegaMenu categories={categories} goals={goals} /></MenuShell>
          )}
          {collection && (
            <MenuShell key={collection.key} id={`menu-${collection.key}`}><CollectionMenu data={collection} /></MenuShell>
          )}
          {menu === "offers" && (
            <MenuShell key="offers" id="menu-offers"><OffersMenu offers={menus.offers} popular={menus.popular} /></MenuShell>
          )}
        </AnimatePresence>
      </motion.header>

      <AnimatePresence>{mega && <Backdrop onClick={() => setMenu(null)} />}</AnimatePresence>
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <MobileMenu open={mobile} onClose={() => setMobile(false)} categories={categories} goals={goals} user={user} />
    </>
  );
}

function Backdrop({ onClick }: { onClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-30 bg-night/60 backdrop-blur-sm"
      onClick={onClick}
    />
  );
}

function MegaMenu({ categories, goals }: { categories: Category[]; goals: Goal[] }) {
  return (
      <div className="container-x grid grid-cols-12 gap-8 py-10">
        <div className="col-span-8 grid grid-cols-5 gap-3">
          {categories.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i, duration: 0.4 }}
            >
              <Link
                href={`/shop?category=${c.slug}`}
                className="stage group relative flex h-56 flex-col overflow-hidden rounded-2xl border border-white/5 p-4"
                style={{ "--stage": c.accent ?? "#ff5b1f" } as React.CSSProperties}
              >
                <ProductImage
                  src={c.image}
                  alt=""
                  width={200}
                  height={240}
                  className="mx-auto h-32 w-auto drop-shadow-2xl transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105"
                />
                <span className="mt-auto font-display text-sm font-extrabold uppercase leading-tight">{c.name}</span>
                <span className="text-[11px] text-smoke">{c.productCount} products</span>
                <span className="absolute inset-x-0 bottom-0 h-0.5 scale-x-0 transition-transform duration-500 group-hover:scale-x-100" style={{ background: c.accent ?? "#ff5b1f" }} />
              </Link>
            </motion.div>
          ))}
        </div>
        <div className="col-span-4 grid grid-cols-2 gap-8">
          <div>
            <p className="eyebrow mb-4">Shop by goal</p>
            <ul className="space-y-2.5">
              {goals.slice(0, 8).map((g) => (
                <li key={g.slug}>
                  <Link href={`/shop?goal=${g.slug}`} className="text-sm text-mist transition-colors hover:text-bone">
                    {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col">
            <p className="eyebrow mb-4">Quick links</p>
            <ul className="space-y-2.5 text-sm text-mist">
              <li><Link href="/shop?sort=newest" className="hover:text-bone">New in</Link></li>
              <li><Link href="/shop?sort=popular" className="hover:text-bone">Bestsellers</Link></li>
              <li><Link href="/shop?veg=true" className="hover:text-bone">Vegan range</Link></li>
              <li><Link href="/offers" className="hover:text-bone">Offers & codes</Link></li>
              <li><Link href="/blog" className="hover:text-bone">The Journal</Link></li>
              <li><Link href="/our-team" className="hover:text-bone">Our team</Link></li>
              <li><Link href="/distributor" className="hover:text-bone">Become a distributor</Link></li>
            </ul>
            <Link
              href="/shop"
              className="group mt-auto inline-flex items-center gap-2 pt-6 font-display text-sm font-extrabold uppercase"
            >
              Shop everything
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
  );
}

function MobileMenu({
  open,
  onClose,
  categories,
  goals,
  user,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  goals: Goal[];
  user: Props["user"];
}) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <Backdrop onClick={onClose} />
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-y-0 left-0 z-50 flex w-[86vw] max-w-sm flex-col bg-coal"
          >
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <Logo />
              <button onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-white/5" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-6">
              <p className="eyebrow mb-3">Categories</p>
              <ul className="space-y-1">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/shop?category=${c.slug}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-white/5">
                      <span className="stage grid size-12 place-items-center rounded-xl" style={{ "--stage": c.accent } as React.CSSProperties}>
                        <ProductImage src={c.image} alt="" width={48} height={48} className="h-10 w-auto" />
                      </span>
                      <span className="font-display text-sm font-extrabold uppercase">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="eyebrow mb-3 mt-8">Goals</p>
              <div className="flex flex-wrap gap-2">
                {goals.map((g) => (
                  <Link key={g.slug} href={`/shop?goal=${g.slug}`} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-mist">
                    {g.name}
                  </Link>
                ))}
              </div>
              <div className="mt-8 grid gap-1 text-sm">
                <Link href="/shop" className="rounded-xl p-3 hover:bg-white/5">Shop all</Link>
                <Link href="/offers" className="rounded-xl p-3 hover:bg-white/5">Offers</Link>
                <Link href="/blog" className="rounded-xl p-3 hover:bg-white/5">Journal</Link>
                <Link href="/wishlist" className="rounded-xl p-3 hover:bg-white/5">Wishlist</Link>
                <Link href="/our-team" className="rounded-xl p-3 hover:bg-white/5">Our team</Link>
                <Link href="/distributor" className="rounded-xl p-3 hover:bg-white/5">Distributor</Link>
                <Link href="/introducer" className="rounded-xl p-3 hover:bg-white/5">Introducer</Link>
                <Link href="/contact" className="rounded-xl p-3 hover:bg-white/5">Contact</Link>
              </div>
            </div>
            <div className="border-t border-white/10 p-5">
              <Link
                href={user ? (user.role === "STAFF" ? "/admin" : "/account") : "/login"}
                className="flex h-12 items-center justify-center rounded-full bg-bone text-xs font-bold uppercase tracking-widest text-night"
              >
                {user ? `Hi, ${user.name.split(" ")[0]}` : "Sign in / Join"}
              </Link>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function IconButton({ label, className, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button aria-label={label} className={cn("grid size-10 place-items-center rounded-full text-mist transition-colors hover:bg-white/5 hover:text-bone", className)} {...props}>
      {children}
    </button>
  );
}

function IconLink({ href, label, count, className, children }: { href: string; label: string; count?: number; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className={cn("relative grid size-10 place-items-center rounded-full text-mist transition-colors hover:bg-white/5 hover:text-bone", className)}>
      {children}
      {!!count && (
        <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-flame px-1 text-[9px] font-black text-night">
          {count}
        </span>
      )}
    </Link>
  );
}
