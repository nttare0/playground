import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/store";
import { isAuthenticatedReq } from "@/lib/auth";
import { generate } from "@/lib/providers";
import { nanoid } from "nanoid";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/providers/test
 * Body: { id?: string, type, model, apiKey?, baseUrl? }
 * Sends a one-shot "ping" completion to verify the provider is reachable.
 */
export async function POST(req: NextRequest) {
  if (!isAuthenticatedReq(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));

  // Build a transient provider from the form (or load an existing one).
  let provider;
  if (body.id) {
    provider = await store.getProvider(body.id);
  }
  if (!provider) {
    provider = {
      id: `test-${nanoid(4)}`,
      name: body.name || "Test",
      type: body.type,
      model: body.model || "",
      apiKey: body.apiKey,
      baseUrl: body.baseUrl,
      color: "#8b5cf6",
      tagline: "test",
      enabled: true,
      temperature: 0.5,
      createdAt: Date.now(),
    };
  } else if (body.apiKey) {
    provider = { ...provider, apiKey: body.apiKey };
  }

  const start = Date.now();
  try {
    const { result, usage } = await generate({
      provider,
      system: "You are a connectivity test. Reply with the single word: pong",
      messages: [{ role: "user", content: "ping" }],
      maxTokens: 16,
    });
    return NextResponse.json({
      ok: true,
      reply: result.content.slice(0, 120),
      fellBack: Boolean(result.fellBack),
      latencyMs: Date.now() - start,
      usage,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message, latencyMs: Date.now() - start },
      { status: 200 },
    );
  }
}
