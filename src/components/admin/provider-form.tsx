"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Provider, ProviderType } from "@/lib/types";
import { cn } from "@/lib/utils";

const COLORS = [
  "#8b5cf6", "#22d3ee", "#f97316", "#10b981", "#ec4899",
  "#eab308", "#3b82f6", "#ef4444", "#a855f7", "#14b8a6",
];

const TYPE_OPTIONS: { value: ProviderType; label: string; hint: string }[] = [
  { value: "simulated", label: "Simulated", hint: "No API key — always works" },
  { value: "claude", label: "Claude (Anthropic)", hint: "Messages API" },
  { value: "openai", label: "OpenAI", hint: "Chat Completions" },
  { value: "gemini", label: "Google Gemini", hint: "generateContent" },
  { value: "openai-compatible", label: "OpenAI-compatible", hint: "Any /v1/chat/completions endpoint" },
];

export function ProviderForm({
  open,
  onClose,
  provider,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  provider?: Provider | null;
  onSaved: () => void;
}) {
  const editing = Boolean(provider);
  const [name, setName] = useState("");
  const [type, setType] = useState<ProviderType>("simulated");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [tagline, setTagline] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [enabled, setEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<null | {
    ok: boolean;
    msg: string;
  }>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(provider?.name ?? "");
    setType((provider?.type as ProviderType) ?? "simulated");
    setModel(provider?.model ?? "");
    setApiKey("");
    setBaseUrl(provider?.baseUrl ?? "");
    setColor(provider?.color ?? COLORS[Math.floor(Math.random() * COLORS.length)]);
    setTagline(provider?.tagline ?? "");
    setTemperature(provider?.temperature ?? 0.7);
    setEnabled(provider?.enabled ?? true);
    setError(null);
    setTestResult(null);
  }, [open, provider]);

  const needsKey = type !== "simulated";

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        name,
        type,
        model,
        color,
        tagline,
        temperature,
        enabled,
        baseUrl: baseUrl || undefined,
      };
      if (apiKey) body.apiKey = apiKey;
      const url = editing ? `/api/providers/${provider!.id}` : "/api/providers";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Failed (${res.status})`);
      }
      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/providers/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: provider?.id,
          type,
          model,
          apiKey: apiKey || undefined,
          baseUrl: baseUrl || undefined,
        }),
      });
      const j = await res.json();
      if (j.ok) {
        setTestResult({
          ok: true,
          msg: j.fellBack
            ? `Reached, but fell back to simulator. (${j.latencyMs}ms)`
            : `Connected — reply: "${j.reply}" (${j.latencyMs}ms)`,
        });
      } else {
        setTestResult({ ok: false, msg: j.error || "Connection failed" });
      }
    } catch (e) {
      setTestResult({ ok: false, msg: (e as Error).message });
    } finally {
      setTesting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit model" : "Add a model"}
      description="Configure an LLM provider. Simulated needs no key and always works."
      className="max-w-xl"
    >
      <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1 scrollbar-thin">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Display name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Claude" />
          </Field>
          <Field label="Provider type">
            <Select value={type} onChange={(e) => setType(e.target.value as ProviderType)}>
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Model">
            <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="gpt-4o" />
          </Field>
          <Field label={`Temperature (${temperature.toFixed(1)})`}>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="mt-2.5 w-full accent-[var(--primary)]"
            />
          </Field>
        </div>

        <Field label="Tagline / role">
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Thoughtful senior engineer" />
        </Field>

        {needsKey && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={editing ? "API key (leave blank to keep)" : "API key"}>
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-…"
              />
            </Field>
            <Field label="Base URL (optional)">
              <Input
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.example.com"
              />
            </Field>
          </div>
        )}

        <Field label="Identity color">
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={cn(
                  "h-7 w-7 rounded-full border-2 transition-transform",
                  color === c ? "scale-110 border-white" : "border-transparent",
                )}
                style={{ background: c }}
                aria-label={`color ${c}`}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
            />
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/30 px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">Enabled</p>
            <p className="text-xs text-muted-foreground">
              Disabled models don't participate in the discussion.
            </p>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>

        {testResult && (
          <div
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs",
              testResult.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300",
            )}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>{testResult.msg}</span>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        {needsKey ? (
          <Button variant="outline" size="sm" onClick={test} disabled={testing}>
            {testing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Test connection"
            )}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || !name.trim()}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Save changes" : "Add model"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
