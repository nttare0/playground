"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Coins,
  Cpu,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  TriangleAlert,
  Users,
  Zap,
} from "lucide-react";
import { Header } from "@/components/workspace/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AgentAvatar } from "@/components/smoothui/agent-avatar";
import { ProviderCard, ProviderRow } from "./provider-card";
import { ProviderForm } from "./provider-form";
import { UsageBars } from "./usage-chart";
import { Provider } from "@/lib/types";

export function AdminDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [rows, setRows] = useState<ProviderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Provider | null>(null);
  const [chartTab, setChartTab] = useState("requests");

  const checkAuth = useCallback(async () => {
    const r = await fetch("/api/admin/session");
    const j = await r.json();
    setAuthed(Boolean(j.authenticated));
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, ur] = await Promise.all([
        fetch("/api/providers").then((r) => r.json()),
        fetch("/api/usage").then((r) => r.json()),
      ]);
      const providers: Provider[] = pr.providers ?? [];
      const usage: Record<string, (typeof ur.rows)[number]> = {};
      for (const row of ur.rows ?? []) usage[row.id] = row;
      setRows(
        providers.map((p) => ({
          ...p,
          hasKey: (p as { hasKey?: boolean }).hasKey,
          usage: usage[p.id],
        })),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authed) void refresh();
  }, [authed, refresh]);

  if (authed === null) {
    return (
      <div className="grid min-h-[100dvh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-mute" />
      </div>
    );
  }

  if (!authed) return <LoginGate onSuccess={() => setAuthed(true)} />;

  const totals = rows.reduce(
    (acc, r) => {
      acc.requests += r.usage?.requests ?? 0;
      acc.tokens += (r.usage?.inputTokens ?? 0) + (r.usage?.outputTokens ?? 0);
      acc.cost += r.usage?.costUsd ?? 0;
      acc.errors += r.usage?.errors ?? 0;
      return acc;
    },
    { requests: 0, tokens: 0, cost: 0, errors: 0 },
  );

  const chartRows = rows.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    requests: r.usage?.requests ?? 0,
    costUsd: r.usage?.costUsd ?? 0,
  }));
  const team = rows.filter((r) => r.enabled);

  async function toggle(p: Provider, enabled: boolean) {
    await fetch(`/api/providers/${p.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    void refresh();
  }
  async function remove(p: Provider) {
    await fetch(`/api/providers/${p.id}`, { method: "DELETE" });
    void refresh();
  }
  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthed(false);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Header
        right={
          <Button variant="ghost" size="sm" onClick={logout} className="text-body">
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        }
      />

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-display text-display-xl font-semibold tracking-tight">
              Admin console
            </h1>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-body">
              Assemble the team. Each model you add becomes a person who joins the
              discussion — proposing, critiquing, and shipping code together.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add member
          </Button>
        </div>

        {/* The team — group-work roster */}
        <section className="mb-12">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-charcoal" />
            <h2 className="font-display text-sm font-semibold">Your team</h2>
            <Badge variant="secondary" className="text-[10px]">
              {team.length} active
            </Badge>
          </div>
          {team.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline-strong px-4 py-8 text-center text-sm text-mute">
              No active members. Add one to start.
            </div>
          ) : (
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-thin sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3 xl:grid-cols-4">
              {team.map((p) => (
                <div
                  key={p.id}
                  className="flex min-w-[180px] items-center gap-3 rounded-xl border border-hairline bg-canvas px-3.5 py-3"
                >
                  <AgentAvatar name={p.name} color={p.color} size={36} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold">{p.name}</p>
                    <p className="truncate text-[11px] text-body">{p.tagline}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Totals — one inverted dark card (requests) per the single-dark-surface rule */}
        <div className="mb-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Total dark icon={<Zap className="h-4 w-4" />} label="Requests" value={totals.requests.toLocaleString()} />
          <Total icon={<Cpu className="h-4 w-4" />} label="Tokens" value={totals.tokens.toLocaleString()} />
          <Total icon={<Coins className="h-4 w-4" />} label="Est. cost" value={`$${totals.cost.toFixed(3)}`} />
          <Total icon={<TriangleAlert className="h-4 w-4" />} label="Fallbacks" value={totals.errors.toLocaleString()} />
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Models */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold">
                <LayoutDashboard className="h-4 w-4 text-charcoal" />
                Models
                <Badge variant="secondary" className="text-[10px]">{rows.length}</Badge>
              </h2>
            </div>
            {loading ? (
              <div className="grid place-items-center rounded-xl border border-hairline py-16 text-sm text-mute">
                <Loader2 className="mb-2 h-5 w-5 animate-spin" />
                Loading…
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {rows.map((p) => (
                  <ProviderCard
                    key={p.id}
                    provider={p}
                    onEdit={() => {
                      setEditing(p);
                      setFormOpen(true);
                    }}
                    onToggle={(enabled) => toggle(p, enabled)}
                    onDelete={() => remove(p)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Usage */}
          <aside>
            <div className="rounded-xl border border-hairline bg-canvas p-5 lg:sticky lg:top-20">
              <h2 className="mb-3 font-display text-sm font-semibold">Usage</h2>
              <Tabs value={chartTab} onValueChange={setChartTab}>
                <TabsList className="mb-4 w-full">
                  <TabsTrigger value="requests" className="flex-1">Requests</TabsTrigger>
                  <TabsTrigger value="cost" className="flex-1">Cost</TabsTrigger>
                </TabsList>
                <TabsContent value="requests">
                  <UsageBars rows={chartRows} metric="requests" />
                </TabsContent>
                <TabsContent value="cost">
                  <UsageBars rows={chartRows} metric="costUsd" />
                </TabsContent>
              </Tabs>

              <div className="mt-5 border-t border-hairline pt-4 text-xs leading-relaxed text-body">
                Each agent turn records tokens and an estimated cost from per-model
                pricing. Models without a key fall back to the simulator at $0.
              </div>
            </div>
          </aside>
        </div>
      </main>

      <ProviderForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        provider={editing}
        onSaved={() => void refresh()}
      />
    </div>
  );
}

function Total({
  icon,
  label,
  value,
  dark,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  dark?: boolean;
}) {
  if (dark) {
    return (
      <div className="rounded-xl surface-dark p-4">
        <div className="flex items-center gap-1.5 text-xs opacity-70">{icon}<span>{label}</span></div>
        <div className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</div>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-hairline bg-canvas p-4">
      <div className="flex items-center gap-1.5 text-xs text-mute">{icon}<span>{label}</span></div>
      <div className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">{value}</div>
    </div>
  );
}

function LoginGate({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (res.ok) onSuccess();
    else setError("Incorrect password");
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Header />
      <main className="grid flex-1 place-items-center px-4 py-10">
        <form
          onSubmit={submit}
          className="w-full max-w-sm rounded-xl border border-hairline bg-canvas p-6"
        >
          <div className="mb-5 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-ink text-canvas">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h1 className="font-display text-heading-md font-semibold">Admin sign-in</h1>
              <p className="text-xs text-body">Required to manage the team.</p>
            </div>
          </div>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
          />
          {error && <p className="mt-2 text-xs text-ink">{error}</p>}
          <Button type="submit" className="mt-3 w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
          </Button>
          <p className="mt-4 text-center text-[11px] text-mute">
            Demo password: <code className="rounded bg-surface-soft px-1 py-0.5 font-mono text-charcoal">admin</code>
          </p>
        </form>
      </main>
    </div>
  );
}
