import { NextResponse, type NextRequest } from "next/server";
import { getSession, getToken } from "@/lib/auth";
import { can } from "@/lib/session";

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:8010").replace(/\/$/, "");

/** Streams the orders CSV from the API using the signed-in staff member's token. */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!can(session, "orders")) return NextResponse.json({ detail: "Not allowed" }, { status: 403 });
  const url = new URL(`${API_URL}/api/admin/orders/export.csv`);
  for (const k of ["status", "q", "payment", "from", "to"]) {
    const v = request.nextUrl.searchParams.get(k);
    if (v) url.searchParams.set(k, v);
  }
  const res = await fetch(url, { headers: { Authorization: `Bearer ${await getToken()}` }, cache: "no-store" });
  if (!res.ok) return NextResponse.json({ detail: "Export failed" }, { status: res.status });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="supremo-orders-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
