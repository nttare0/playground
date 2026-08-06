import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { store } from "@/lib/store";
import { isAuthenticatedReq } from "@/lib/auth";
import { Provider, ProviderType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/providers — list providers (secrets stripped). */
export async function GET() {
  const providers = await store.getProvidersSafe();
  return NextResponse.json({ providers });
}

/** POST /api/providers — create a provider (admin only). */
export async function POST(req: NextRequest) {
  if (!isAuthenticatedReq(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const errors = validate(body);
  if (errors.length) {
    return NextResponse.json({ error: errors.join(" ") }, { status: 400 });
  }

  const provider: Provider = {
    id: body.id?.trim() || nanoid(10),
    name: body.name.trim(),
    type: body.type as ProviderType,
    model: body.model?.trim() || defaultModel(body.type),
    apiKey: body.apiKey?.trim() || undefined,
    baseUrl: body.baseUrl?.trim() || undefined,
    color: body.color || randomColor(),
    tagline: body.tagline?.trim() || defaultTagline(body.type),
    enabled: body.enabled ?? true,
    temperature: clamp(Number(body.temperature ?? 0.7), 0, 2),
    createdAt: Date.now(),
  };

  await store.addProvider(provider);
  return NextResponse.json(
    { provider: stripSecret(provider) },
    { status: 201 },
  );
}

function validate(b: Record<string, unknown>): string[] {
  const e: string[] = [];
  if (!b.name || typeof b.name !== "string" || !b.name.trim())
    e.push("Name is required.");
  const allowed = [
    "claude",
    "openai",
    "gemini",
    "openai-compatible",
    "simulated",
  ];
  if (!allowed.includes(b.type as string)) e.push("Invalid provider type.");
  return e;
}

function defaultModel(type: string): string {
  switch (type) {
    case "claude":
      return "claude-3-5-sonnet-20241022";
    case "openai":
      return "gpt-4o";
    case "gemini":
      return "gemini-1.5-pro";
    case "openai-compatible":
      return "local-model";
    default:
      return "simulated-1";
  }
}

function defaultTagline(type: string): string {
  switch (type) {
    case "claude":
      return "Anthropic Claude — thoughtful reasoning";
    case "openai":
      return "OpenAI GPT — fast, broad knowledge";
    case "gemini":
      return "Google Gemini — multimodal & long context";
    case "openai-compatible":
      return "OpenAI-compatible endpoint";
    default:
      return "Simulated agent — no API key needed";
  }
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : 0.7));
}

const PALETTE = [
  "#8b5cf6", "#22d3ee", "#f97316", "#10b981", "#ec4899",
  "#eab308", "#3b82f6", "#ef4444", "#a855f7", "#14b8a6",
];
function randomColor() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

function stripSecret(p: Provider) {
  const { apiKey, ...rest } = p;
  return { ...rest, hasKey: Boolean(apiKey) };
}
