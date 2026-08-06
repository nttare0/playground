import { NextRequest, NextResponse } from "next/server";
import { login } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/admin/login { password } */
export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({}));
  const ok = await login(String(password ?? ""));
  if (!ok) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
