import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { PRICING, UsageStat } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/usage — aggregated usage per provider. */
export async function GET() {
  const [providers, usage] = await Promise.all([
    store.getProvidersSafe(),
    store.getUsage(),
  ]);

  const rows = providers.map((p) => {
    const u: UsageStat =
      usage[p.id] ?? {
        providerId: p.id,
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        costUsd: 0,
        lastUsed: 0,
        errors: 0,
      };
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      type: p.type,
      model: p.model,
      enabled: p.enabled,
      hasKey: (p as { hasKey?: boolean }).hasKey ?? false,
      pricePerMTokens: PRICING[p.type],
      ...u,
    };
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.requests += r.requests;
      acc.inputTokens += r.inputTokens;
      acc.outputTokens += r.outputTokens;
      acc.costUsd += r.costUsd;
      acc.errors += r.errors;
      return acc;
    },
    { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, errors: 0 },
  );

  return NextResponse.json({ rows, totals });
}
