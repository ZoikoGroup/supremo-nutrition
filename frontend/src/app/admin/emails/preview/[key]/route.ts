import { NextResponse } from "next/server";
import { getSession, getToken } from "@/lib/auth";
import { can } from "@/lib/session";

const API_URL = (process.env.API_URL ?? "http://127.0.0.1:8010").replace(/\/$/, "");

/** Proxies an email template preview (HTML) from the API with the staff member's token, for the preview iframe. */
export async function GET(_req: Request, ctx: RouteContext<"/admin/emails/preview/[key]">) {
  const session = await getSession();
  if (!can(session, "settings")) return new NextResponse("Not allowed", { status: 403 });
  const { key } = await ctx.params;
  if (!/^[a-z0-9_]+$/.test(key)) return new NextResponse("Not found", { status: 404 });
  const res = await fetch(`${API_URL}/api/admin/emails/preview/${key}`, {
    headers: { Authorization: `Bearer ${await getToken()}` },
    cache: "no-store",
  });
  if (!res.ok) return new NextResponse("Preview unavailable", { status: res.status });
  return new NextResponse(await res.text(), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": "script-src 'none'; frame-ancestors 'self'",
    },
  });
}
