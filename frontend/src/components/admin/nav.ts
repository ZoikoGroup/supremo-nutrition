import {
  BadgePercent,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  Handshake,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Newspaper,
  Package,
  Receipt,
  RotateCcw,
  Settings,
  ShieldCheck,
  Star,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: LucideIcon; perm: string };
export type NavSection = { title: string; items: NavItem[] };

export const ADMIN_NAV: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard, perm: "dashboard" }],
  },
  {
    title: "Catalogue",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, perm: "products" },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, perm: "products" },
      { label: "Inventory", href: "/admin/inventory", icon: Boxes, perm: "inventory" },
    ],
  },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: Receipt, perm: "orders" },
      { label: "Payments", href: "/admin/payments", icon: CreditCard, perm: "payments" },
      { label: "Returns", href: "/admin/returns", icon: RotateCcw, perm: "returns" },
      { label: "Customers", href: "/admin/customers", icon: Users, perm: "customers" },
      { label: "Partner applications", href: "/admin/applications", icon: Handshake, perm: "messages" },
    ],
  },
  {
    title: "Marketing & content",
    items: [
      { label: "Coupons", href: "/admin/coupons", icon: BadgePercent, perm: "marketing" },
      { label: "Banners", href: "/admin/banners", icon: ImageIcon, perm: "content" },
      { label: "Pages", href: "/admin/pages", icon: FileText, perm: "content" },
      { label: "Blog", href: "/admin/blog", icon: Newspaper, perm: "content" },
      { label: "Reviews", href: "/admin/reviews", icon: Star, perm: "content" },
      { label: "Messages", href: "/admin/messages", icon: MessageSquare, perm: "messages" },
    ],
  },
  {
    title: "Configuration",
    items: [
      { label: "Store settings", href: "/admin/settings", icon: Settings, perm: "settings" },
      { label: "Shipping", href: "/admin/shipping", icon: Truck, perm: "settings" },
      { label: "Emails", href: "/admin/emails", icon: Mail, perm: "settings" },
      { label: "Staff & roles", href: "/admin/staff", icon: ShieldCheck, perm: "staff" },
    ],
  },
];

export function hasPerm(perms: string[], perm: string) {
  return perms.includes("*") || perms.includes(perm);
}

export function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
}
