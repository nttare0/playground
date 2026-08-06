import { cookies } from "next/headers";
import { NextRequest } from "next/server";

/**
 * Demo-grade admin auth. A single shared password (env-configurable, default
 * "admin") grants a signed-ish session cookie. Sufficient to gate the admin
 * surface in this demo; swap for real auth in production.
 */

const COOKIE = "arena_admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin";

function token(): string {
  // Deterministic per process; fine for a demo gate.
  return Buffer.from(`arena::${ADMIN_PASSWORD}`).toString("base64url");
}

export async function login(password: string): Promise<boolean> {
  const ok =
    password === ADMIN_PASSWORD ||
    (await timingSafeEqualString(password, ADMIN_PASSWORD));
  if (ok) {
    (await cookies()).set(COOKIE, token(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return ok;
}

export async function logout(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAuthenticated(): Promise<boolean> {
  const c = (await cookies()).get(COOKIE);
  return Boolean(c && c.value === token());
}

/** Read auth from a NextRequest (for use inside route handlers). */
export function isAuthenticatedReq(req: NextRequest): boolean {
  const c = req.cookies.get(COOKIE);
  return Boolean(c && c.value === token());
}

async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

export const ADMIN_HINT = ADMIN_PASSWORD;
