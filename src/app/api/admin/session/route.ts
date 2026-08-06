import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated, logout } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ authenticated: await isAuthenticated() });
}

export async function DELETE(req: NextRequest) {
  if (await isAuthenticated()) {
    await logout();
  }
  return NextResponse.json({ ok: true });
}
