"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Coins,
  Cpu,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Header } from "@/components/workspace/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
      <div className="grid h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!authed) {
    return <LoginGate onSuccess={() => setAuthed(true)} />;
  }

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
    <div className="flex min-h-screen flex-col">
      <Header
        right={
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <LayoutDashboard className="h-6 w-6 text-primary" />
              Admin console
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage which LLMs join the team and watch their usage in real time.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add model
          </Button>
        </div>

        {/* Totals */}
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Total icon={<Zap className="h-4 w-4" />} label="Total requests" value={totals.requests.toLocaleString()} tint="text-violet-300" />
          <Total icon={<Cpu className="h-4 w-4" />} label="Total tokens" value={totals.tokens.toLocaleString()} tint="text-cyan-300" />
          <Total icon={<Coins className="h-4 w-4" />} label="Estimated cost" value={`$${totals.cost.toFixed(3)}`} tint="text-amber-300" />
          <Total icon={<TriangleAlert className="h-4 w-4" />} label="Errors / fallbacks" value={totals.errors.toLocaleString()} tint="text-rose-300" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Provider grid */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Models{" "}
                <Badge variant="secondary" className="ml-1">
                  {rows.length}
                </Badge>
              </h2>
            </div>
            {loading ? (
              <div className="grid place-items-center py-16 text-sm text-muted-foreground">
                <Loader2 className="mb-2 h-5 w-5 animate-spin" />
                Loading models…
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

          {/* Usage panel */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">Usage breakdown</h2>
              </div>
              <Tabs value={chartTab} onValueChange={setChartTab}>
                <TabsList className="mb-3 w-full">
                  <TabsTrigger value="requests" className="flex-1">
                    Requests
                  </TabsTrigger>
                  <TabsTrigger value="cost" className="flex-1">
                    Cost
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="requests">
                  <UsageBars rows={chartRows} metric="requests" />
                </TabsContent>
                <TabsContent value="cost">
                  <UsageBars rows={chartRows} metric="costUsd" />
                </TabsContent>
              </Tabs>
            </div>

            <div className="rounded-2xl border border-border bg-secondary/20 p-4 text-xs leading-relaxed text-muted-foreground">
              <p className="mb-1 font-medium text-foreground">How usage is tracked</p>
              Every agent turn records input/output tokens and an estimated cost
              based on each provider's per-million pricing. Models without an API
              key automatically fall back to the simulator and cost $0.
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
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className={"flex items-center gap-1.5 text-xs " + tint}>
        {icon}
        <span className="text-muted-foreground">{label}</span>
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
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
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="grid flex-1 place-items-center px-4">
        <form
          onSubmit={submit}
          className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
        >
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold">Admin sign-in</h1>
              <p className="text-xs text-muted-foreground">
                Required to manage models.
              </p>
            </div>
          </div>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
          />
          {error && (
            <p className="mt-2 text-xs text-rose-400">{error}</p>
          )}
          <Button type="submit" className="mt-3 w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
          </Button>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            Demo password: <code className="rounded bg-secondary px-1 py-0.5">admin</code>
          </p>
        </form>
      </main>
    </div>
  );
}
