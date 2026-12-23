// Shapes returned by the Python (FastAPI) backend. Money is integer pence (GBP).

export type Role = "CUSTOMER" | "STAFF";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar?: string | null;
  role: Role;
  permissions: string[];
  marketingOptIn: boolean;
  createdAt: string;
};

export type PageOf<T> = { items: T[]; total: number; page: number; pageSize: number };

export type CategoryRef = { id: string; name: string; slug: string };

export type Category = CategoryRef & {
  description: string | null;
  image: string | null;
  accent: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  featured: boolean;
  productCount: number;
};

export type Variant = {
  id: string;
  sku: string;
  flavour: string | null;
  size: string | null;
  label: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  weightGrams: number | null;
  image: string | null;
  isActive: boolean;
};

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  brand: string;
  category: CategoryRef | null;
  image: string;
  hoverImage: string | null;
  price: number;
  compareAtPrice: number | null;
  rating: number;
  reviewCount: number;
  badge: string | null;
  isVeg: boolean;
  inStock: boolean;
  totalStock: number;
  flavours: string[];
  sizes: string[];
  goals: string[];
  defaultVariant: Variant | null;
  variantCount: number;
  featured: boolean;
  isActive: boolean;
};

export type Review = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  verified: boolean;
  approved: boolean;
  createdAt: string;
  userName: string;
};

export type ProductDetail = ProductCardData & {
  shortDescription: string | null;
  description: string;
  images: string[];
  highlights: string[];
  nutrition: { label: string; value: string }[];
  servingSize: string | null;
  ingredients: string | null;
  howToUse: string[];
  faqs: { q: string; a: string }[];
  tags: string[];
  variants: Variant[];
  reviews: Review[];
  ratingBreakdown: Record<string, number>;
  metaTitle: string | null;
  metaDescription: string | null;
  sortOrder: number;
};

export type Facets = {
  categories: Category[];
  flavours: string[];
  goals: string[];
  priceMin: number;
  priceMax: number;
};

export type Goal = { slug: string; name: string };

export type AddressInput = {
  label?: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  isDefault?: boolean;
};

export type Address = AddressInput & { id: string; isDefault: boolean };

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  stock: number;
  quantity: number;
};

export type ShippingMethod = {
  id: string;
  name: string;
  description: string | null;
  rate: number;
  freeAbove: number | null;
  minDays: number;
  maxDays: number;
  codAvailable: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type Quote = {
  lines: CartLine[];
  subtotal: number;
  mrpTotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  tax: number;
  total: number;
  coupon: { code: string; type: string; value: number; description: string | null } | null;
  couponError: string | null;
  shippingMethodId: string | null;
  shippingMethods: ShippingMethod[];
  codAvailable: boolean;
  issues: string[];
};

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type OrderItem = {
  id: string;
  productId: string | null;
  variantId: string | null;
  name: string;
  variantName: string | null;
  sku: string | null;
  slug: string | null;
  image: string;
  price: number;
  quantity: number;
  returnedQuantity: number;
};

export type OrderEvent = {
  id: string;
  status: string;
  title: string;
  note: string | null;
  actor: string;
  public: boolean;
  createdAt: string;
};

export type CustomerRef = { id: string; name: string; email: string; phone: string | null };

export type Payment = {
  id: string;
  orderId: string | null;
  orderNumber: string | null;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  method: string | null;
  amount: number;
  currency: string;
  status: string;
  error: string | null;
  customerEmail: string | null;
  createdAt: string;
};

export type Refund = {
  id: string;
  orderId: string;
  orderNumber: string | null;
  returnId: string | null;
  amount: number;
  reason: string | null;
  method: string;
  status: string;
  providerRef: string | null;
  createdBy: string | null;
  createdAt: string;
};

export type ReturnStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PICKED_UP" | "RECEIVED" | "REFUNDED";

export type ReturnRequest = {
  id: string;
  rmaNumber: string;
  orderId: string;
  orderNumber: string;
  items: { orderItemId: string; name: string; variantName: string | null; quantity: number; price: number; image?: string }[];
  reason: string;
  details: string | null;
  status: ReturnStatus;
  refundAmount: number;
  adminNote: string | null;
  customer: CustomerRef | null;
  createdAt: string;
  updatedAt: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  email: string;
  status: OrderStatus;
  paymentMethod: "ONLINE" | "COD";
  paymentStatus: string;
  subtotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  tax: number;
  total: number;
  refundedAmount: number;
  couponCode: string | null;
  shippingMethod: string | null;
  address: Record<string, string | null>;
  notes: string | null;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  estimatedDelivery: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  events: OrderEvent[];
  returns: ReturnRequest[];
  canCancel: boolean;
  canReturn: boolean;
  customer: CustomerRef | null;
  payments: Payment[];
  refunds: Refund[];
};

export type Banner = {
  id: string;
  placement: "HERO" | "PROMO" | "STRIP";
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image: string | null;
  /** Lifestyle photograph behind HERO slides. */
  photo: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  accent: string | null;
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
};

export type ContentPage = {
  id: string;
  slug: string;
  title: string;
  content: string;
  metaDescription: string | null;
  isPublished: boolean;
  updatedAt: string;
};

export type Offer = {
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  maxDiscount: number | null;
  minOrder: number;
  firstOrderOnly: boolean;
  expiresAt: string | null;
};

export type Coupon = Offer & {
  id: string;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  isPublic: boolean;
  active: boolean;
  startsAt: string | null;
  createdAt: string;
};

export type StoreSettings = {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsapp: string;
  address: string;
  vatRate: number;
  codEnabled: boolean;
  codFee: number;
  codMaxOrder: number;
  returnWindowDays: number;
  announcement: string[];
  social: Record<string, string>;
  homeStats: { value: string; label: string }[];
};

/* ───────────── Admin ───────────── */
export type InventoryRow = {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  image: string;
  sku: string;
  label: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  status: "IN_STOCK" | "LOW" | "OUT";
};

export type StockMovement = {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  label: string;
  delta: number;
  stockAfter: number;
  reason: string;
  reference: string | null;
  note: string | null;
  createdAt: string;
};

export type Stats = {
  revenue: number;
  revenuePrev: number;
  orders: number;
  ordersPrev: number;
  customers: number;
  newCustomers: number;
  avgOrderValue: number;
  pendingOrders: number;
  returnsOpen: number;
  refunded: number;
  repeatRate: number;
  revenueByDay: { date: string; revenue: number; orders: number }[];
  statusBreakdown: Record<string, number>;
  paymentBreakdown: Record<string, number>;
  categorySales: { name: string; revenue: number }[];
  topProducts: { productId: string | null; name: string; units: number; revenue: number }[];
  lowStock: InventoryRow[];
  recentOrders: Order[];
  newMessages: number;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  marketingOptIn: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  orderCount: number;
  totalSpent: number;
};

export type CustomerDetail = Customer & { notes: string | null; addresses: Address[]; orders: Order[] };

export type AdminReview = Review & { productName: string; productSlug: string };

export type Message = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: "NEW" | "READ" | "RESOLVED";
  createdAt: string;
};

export type AdminRole = {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  isSystem: boolean;
  userCount: number;
};

export type Staff = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  adminRoleId: string | null;
  roleName: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AuditEntry = {
  id: string;
  userName: string;
  action: string;
  entity: string;
  entityId: string | null;
  summary: string | null;
  createdAt: string;
};

export type EmailLogEntry = {
  id: string;
  to: string;
  subject: string;
  template: string;
  status: string;
  error: string | null;
  createdAt: string;
  sentAt: string | null;
};

/* ───────────── Journal ───────────── */
export type BlogCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  author: string;
  category: string | null;
  tags: string[];
  featured: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  readingMinutes: number;
  updatedAt: string;
};

export type BlogPost = BlogCard & {
  content: string;
  productSlugs: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
};

export type BlogPostPage = { post: BlogPost; products: ProductCardData[]; related: BlogCard[] };

export type PartnerApplication = {
  id: string;
  reference: string;
  kind: "DISTRIBUTOR" | "INTRODUCER";
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  address: string;
  city: string;
  postCode: string;
  country: string;
  businessType: string;
  website: string | null;
  contactPerson: string;
  position: string;
  phone: string | null;
  email: string | null;
  products: { slug: string; name: string | null; quantity: number }[];
  comments: string | null;
  status: "NEW" | "REVIEWING" | "APPROVED" | "DECLINED";
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SavedCard = {
  id: string;
  provider: "stripe" | "demo";
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  holderName: string | null;
  nickname: string | null;
  isDefault: boolean;
  expired: boolean;
  createdAt: string;
};
