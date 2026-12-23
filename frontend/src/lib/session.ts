// Edge-safe verification of the JWT issued by the Python backend.
// Used by proxy.ts and server code; the secret must match backend JWT_SECRET.
import { jwtVerify } from "jose";

export const SESSION_COOKIE = "sn_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type SessionPayload = {
  sub: string;
  name: string;
  email: string;
  /** Profile photo URL, if the customer uploaded one. */
  avatar?: string | null;
  role: "CUSTOMER" | "STAFF";
  /** Admin permissions (for showing/hiding UI only — the API re-checks every call). */
  perms: string[];
};

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set (frontend/.env) — it must match the backend");
  return new TextEncoder().encode(s);
}

export async function verifySession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export function can(session: SessionPayload | null, perm: string) {
  if (!session || session.role !== "STAFF") return false;
  return session.perms?.includes("*") || session.perms?.includes(perm);
}
