import { Announcement } from "@/components/store/announcement";
import { CartDrawer } from "@/components/store/cart-drawer";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { AccountSync } from "@/components/store/sync";
import { getSession } from "@/lib/auth";
import { getCategories, getGoals, getNavMenus, getSettings } from "@/lib/queries";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [session, settings, categories, goals, menus] = await Promise.all([
    getSession(),
    getSettings(),
    getCategories(),
    getGoals(),
    getNavMenus(),
  ]);
  const user = session ? { name: session.name, role: session.role, avatar: session.avatar ?? null } : null;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-bone focus:px-4 focus:py-2 focus:text-night">
        Skip to content
      </a>
      <Announcement messages={settings.announcement} />
      <Header categories={categories} goals={goals} menus={menus} user={user} />
      <main id="main" className="flex-1">{children}</main>
      <Footer settings={settings} categories={categories} />
      <CartDrawer />
      <AccountSync signedIn={!!session && session.role === "CUSTOMER"} />
    </>
  );
}
