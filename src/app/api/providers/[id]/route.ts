import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { isAuthenticatedReq } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/providers/[id] — update fields (admin). */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  if (!isAuthenticatedReq(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = { ...body };

  // Numeric coercion.
  if (patch.temperature !== undefined) {
    patch.temperature = Math.max(0, Math.min(2, Number(patch.temperature) || 0.7));
  }
  // Empty baseUrl → unset.
  if (patch.baseUrl === "") patch.baseUrl = undefined;

  const updated = await store.updateProvider(params.id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { apiKey, ...rest } = updated;
  return NextResponse.json({ provider: { ...rest, hasKey: Boolean(apiKey) } });
}

/** DELETE /api/providers/[id] — remove (admin). */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  if (!isAuthenticatedReq(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const ok = await store.removeProvider(params.id);
  return NextResponse.json({ ok });
}
