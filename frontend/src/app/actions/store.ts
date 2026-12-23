"use server";

import { revalidatePath } from "next/cache";
import { api, attempt } from "@/lib/api";
import { getSession } from "@/lib/auth";
import type {
  Address,
  AddressInput,
  CartLine,
  Order,
  PageOf,
  ProductCardData,
  Quote,
  Review,
  SavedCard,
} from "@/lib/types";

type Line = { variantId: string; quantity: number };

/* ───────────── Search & catalogue (client widgets) ───────────── */
export async function searchSuggest(q: string) {
  if (!q.trim()) return { products: [] as ProductCardData[], categories: [], total: 0 };
  return api<{ products: ProductCardData[]; categories: { name: string; slug: string }[]; total: number }>(
    "/api/search/suggest",
    { query: { q: q.slice(0, 80) }, revalidate: 30 },
  );
}

export async function productsByIds(ids: string[]) {
  if (!ids.length) return [] as ProductCardData[];
  const res = await api<PageOf<ProductCardData>>("/api/products", {
    query: { ids: ids.slice(0, 100).join(","), pageSize: 100 },
    auth: false,
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  return res.items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/* ───────────── Newsletter & contact ───────────── */
export async function subscribe(email: string) {
  return attempt(() => api("/api/subscribe", { method: "POST", auth: false, body: { email } }));
}

export async function sendMessage(data: { name: string; email: string; phone?: string; subject?: string; message: string }) {
  const clean = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v === "" ? null : v]));
  return attempt(() => api("/api/messages", { method: "POST", auth: false, body: clean }));
}

/* ───────────── Reviews ───────────── */
export async function addReview(slug: string, input: { rating: number; title?: string; body: string }) {
  if (!(await getSession())) return { ok: false as const, error: "Please sign in to write a review" };
  const res = await attempt(() =>
    api<Review>(`/api/products/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      body: { ...input, title: input.title || null },
    }),
  );
  if (res.ok) revalidatePath(`/product/${slug}`);
  return res;
}

/* ───────────── Bag & checkout ───────────── */
export async function getQuote(input: {
  items: Line[];
  coupon?: string | null;
  shippingMethodId?: string | null;
  paymentMethod?: "ONLINE" | "COD";
}) {
  return attempt(() => api<Quote>("/api/checkout/quote", { method: "POST", body: input }));
}

export async function getPaymentConfig() {
  return api<{ provider: "stripe" | "demo"; publishableKey: string | null; currency: string }>(
    "/api/checkout/payment-config",
    { auth: false },
  );
}

export type CheckoutPayload = {
  items: Line[];
  coupon?: string | null;
  shippingMethodId: string;
};

export async function startPayment(input: CheckoutPayload & { savedCardId?: string | null }) {
  return attempt(() =>
    api<{
      provider: "stripe" | "demo";
      paymentId: string;
      providerOrderId: string;
      clientSecret: string | null;
      publishableKey: string | null;
      amount: number;
      currency: string;
    }>("/api/checkout/payment", { method: "POST", body: { ...input, paymentMethod: "ONLINE" } }),
  );
}

export async function demoPay(input: { paymentId: string; cardNumber?: string; expiry?: string; cvc?: string; name?: string; savedCardId?: string }) {
  return attempt(() =>
    api<{ providerOrderId: string; providerPaymentId: string; signature: string }>("/api/checkout/demo-pay", {
      method: "POST",
      body: input,
    }),
  );
}

export async function reportPaymentFailed(providerOrderId: string, reason: string) {
  return attempt(() => api("/api/checkout/payment-failed", { method: "POST", body: { providerOrderId, reason } }));
}

export type PlaceOrderInput = CheckoutPayload & {
  address: AddressInput;
  saveAddress?: boolean;
  paymentMethod: "ONLINE" | "COD";
  payment?: { providerOrderId: string; providerPaymentId?: string | null; signature?: string | null };
  notes?: string;
};

export async function placeOrder(input: PlaceOrderInput) {
  const res = await attempt(() => api<Order>("/api/checkout/orders", { method: "POST", body: input }));
  if (res.ok) {
    revalidatePath("/account", "layout");
    revalidatePath("/shop");
  }
  return res;
}

/* ───────────── Server bag & wishlist sync ───────────── */
export async function loadServerCart() {
  if (!(await getSession())) return null;
  return attempt(() => api<CartLine[]>("/api/account/cart"));
}

export async function saveServerCart(items: Line[]) {
  if (!(await getSession())) return { ok: true as const, data: null };
  return attempt(() => api("/api/account/cart", { method: "PUT", body: { items } }));
}

export async function mergeWishlist(productIds: string[]) {
  if (!(await getSession())) return null;
  return attempt(() => api<string[]>("/api/account/wishlist/merge", { method: "POST", body: { productIds } }));
}

export async function setWishlisted(productId: string, saved: boolean) {
  if (!(await getSession())) return { ok: true as const, data: null };
  return attempt(() =>
    api(`/api/account/wishlist/${encodeURIComponent(productId)}`, { method: saved ? "PUT" : "DELETE" }),
  );
}

/* ───────────── Account ───────────── */
export async function listAddresses() {
  return attempt(() => api<Address[]>("/api/account/addresses"));
}

export async function saveAddress(input: AddressInput, id?: string) {
  const res = await attempt(() =>
    api<Address>(id ? `/api/account/addresses/${id}` : "/api/account/addresses", {
      method: id ? "PUT" : "POST",
      body: input,
    }),
  );
  if (res.ok) revalidatePath("/account/addresses");
  return res;
}

export async function deleteAddress(id: string) {
  const res = await attempt(() => api(`/api/account/addresses/${id}`, { method: "DELETE" }));
  if (res.ok) revalidatePath("/account/addresses");
  return res;
}

export async function cancelOrder(orderNumber: string, reason?: string) {
  const res = await attempt(() =>
    api<Order>(`/api/account/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: "POST",
      body: { reason: reason || null },
    }),
  );
  if (res.ok) revalidatePath("/account", "layout");
  return res;
}

export async function requestReturn(
  orderNumber: string,
  input: { items: { orderItemId: string; quantity: number }[]; reason: string; details?: string },
) {
  const res = await attempt(() =>
    api<Order>(`/api/account/orders/${encodeURIComponent(orderNumber)}/returns`, {
      method: "POST",
      body: { ...input, details: input.details || null },
    }),
  );
  if (res.ok) revalidatePath("/account", "layout");
  return res;
}

/* ───────────── Partner applications ───────────── */
export type PartnerApplicationInput = {
  kind: "DISTRIBUTOR" | "INTRODUCER";
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  address: string;
  city: string;
  postCode: string;
  country: string;
  businessType: string;
  website?: string;
  contactPerson: string;
  position: string;
  phone?: string;
  email?: string;
  products: { slug: string; quantity: number }[];
  comments?: string;
};

export async function applyPartner(input: PartnerApplicationInput) {
  const body = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v === "" ? null : v]));
  return attempt(() => api<{ reference: string }>("/api/partners/applications", { method: "POST", auth: false, body }));
}

// ───────────── saved cards ─────────────
export async function listCards() {
  return attempt(() => api<SavedCard[]>("/api/account/cards"));
}

export async function startCardSetup() {
  return attempt(() =>
    api<{ provider: "stripe" | "demo"; setupIntentId: string | null; clientSecret: string | null; publishableKey: string | null }>(
      "/api/account/cards/setup",
      { method: "POST" },
    ),
  );
}

export type CardInput = {
  setupIntentId?: string;
  cardNumber?: string;
  expiry?: string;
  cvc?: string;
  holderName?: string;
  nickname?: string;
  makeDefault?: boolean;
};

export async function addCard(input: CardInput) {
  const res = await attempt(() => api<SavedCard>("/api/account/cards", { method: "POST", body: input }));
  if (res.ok) revalidatePath("/account/payments");
  return res;
}

export async function updateCard(id: string, input: { nickname?: string; isDefault?: boolean }) {
  const res = await attempt(() => api<SavedCard>(`/api/account/cards/${id}`, { method: "PATCH", body: input }));
  if (res.ok) revalidatePath("/account/payments");
  return res;
}

export async function deleteCard(id: string) {
  const res = await attempt(() => api(`/api/account/cards/${id}`, { method: "DELETE" }));
  if (res.ok) revalidatePath("/account/payments");
  return res;
}
