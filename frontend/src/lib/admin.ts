// Small helpers shared by the admin panel (client- and server-safe).

/** "24.99" → 2499 pence. Empty / invalid → null. */
export function toPence(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** 2499 → "24.99" for money inputs. */
export function fromPence(p: number | null | undefined): string {
  if (p === null || p === undefined) return "";
  return (p / 100).toFixed(2);
}

/** ISO (UTC) → value for <input type="datetime-local"> in the browser's local time. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value → ISO string, or null when empty. */
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO → "YYYY-MM-DD" for <input type="date">. */
export function toDateInput(iso: string | null | undefined): string {
  return toLocalInput(iso).slice(0, 10);
}

/** Build "/admin/x?a=1&b=2" from current params plus overrides (undefined/"" removes a key). */
export function hrefWith(
  pathname: string,
  current: Record<string, string | string[] | undefined>,
  patch: Record<string, string | number | null | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    if (typeof v === "string" && v) sp.set(k, v);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === null || v === "") sp.delete(k);
    else sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `${pathname}?${s}` : pathname;
}

/** First value of a search param. */
export function sp(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function pageNum(v: string | string[] | undefined): number {
  const n = Number(sp(v));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Percentage change; null when there's no baseline. */
export function delta(now: number, prev: number): number | null {
  if (!prev) return now ? null : 0;
  return ((now - prev) / prev) * 100;
}

export function compactPrice(pence: number) {
  const v = pence / 100;
  if (Math.abs(v) >= 1_000_000) return `£${(v / 1_000_000).toFixed(1)}m`;
  if (Math.abs(v) >= 10_000) return `£${(v / 1000).toFixed(1)}k`;
  return `£${v.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;
}

export function relativeTime(iso: string | null | undefined) {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Rows → CSV text (RFC 4180 quoting). */
export function toCsv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const s = c === null || c === undefined ? "" : String(c);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n");
}

export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function randomCode(prefix = "SUPREMO", len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  for (const n of buf) out += chars[n % chars.length];
  return prefix ? `${prefix}-${out}` : out;
}

/** Order flow — mirrors backend/app/orders.py FLOW. */
export const ORDER_FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"] as const;

/** Next statuses an admin may move an order to (forward-only; cancel before shipping). */
export function nextOrderStatuses(status: string): string[] {
  if (status === "CANCELLED" || status === "RETURNED") return [];
  const i = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);
  if (i < 0) return [];
  const next: string[] = ORDER_FLOW.slice(i + 1) as unknown as string[];
  if (i < ORDER_FLOW.indexOf("SHIPPED")) next.push("CANCELLED");
  return next;
}

/** Return flow — mirrors RETURN_FLOW in backend/app/routers/admin_orders.py. */
export const RETURN_FLOW: Record<string, string[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["PICKED_UP", "RECEIVED", "REJECTED"],
  PICKED_UP: ["RECEIVED"],
  RECEIVED: ["REFUNDED"],
};

export const COURIERS = ["Royal Mail", "DPD", "Evri", "UPS", "DHL", "Other"] as const;

export const COURIER_TRACKING: Record<string, string> = {
  "Royal Mail": "https://www.royalmail.com/track-your-item#/tracking-results/",
  DPD: "https://track.dpd.co.uk/parcels/",
  Evri: "https://www.evri.com/track/parcel/",
  UPS: "https://www.ups.com/track?tracknum=",
  DHL: "https://www.dhl.com/gb-en/home/tracking.html?tracking-id=",
};

export const ACCENTS = ["#ff5b1f", "#ffc21a", "#7ee03a", "#19c6ff", "#ff3d8b", "#a78bfa", "#f4f2ee"];
