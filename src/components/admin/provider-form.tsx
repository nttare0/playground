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

const TYPE_OPTIONS: { value: ProviderType; label: string }[] = [
  { value: "simulated", label: "Simulated (no key)" },
  { value: "claude", label: "Claude (Anthropic)" },
  { value: "openai", label: "OpenAI" },
  { value: "gemini", label: "Google Gemini" },
  { value: "openai-compatible", label: "OpenAI-compatible" },
];

/** Roles frame each model as a person with a job on the team. */
const ROLES: { id: string; label: string; tagline: string; temp: number }[] = [
  { id: "architect", label: "Architect", tagline: "Designs robust structure and owns the contract", temp: 0.4 },
  { id: "critic", label: "Critic", tagline: "Finds edge cases, risks, and weak assumptions", temp: 0.3 },
  { id: "researcher", label: "Researcher", tagline: "Explores creative, broad approaches first", temp: 0.9 },
  { id: "engineer", label: "Engineer", tagline: "Turns ideas into clean, working code", temp: 0.5 },
  { id: "synthesizer", label: "Synthesizer", tagline: "Reconciles the team into one decisive answer", temp: 0.4 },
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
  const [role, setRole] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<null | { ok: boolean; msg: string }>(null);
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
    setRole("");
    setError(null);
    setTestResult(null);
  }, [open, provider]);

  const needsKey = type !== "simulated";

  function applyRole(r: (typeof ROLES)[number]) {
    setRole(r.id);
    setTagline(r.tagline);
    setTemperature(r.temp);
    if (!name.trim()) setName(r.label);
  }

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
      title={editing ? "Edit team member" : "Add a team member"}
      description="Each model joins the team with a role. They'll discuss tasks together like people in a group."
      className="max-w-xl"
    >
      <div className="max-h-[68vh] space-y-5 overflow-y-auto pr-1 scrollbar-thin">
        {/* Role presets */}
        {!editing && (
          <div>
            <Label className="mb-2 block">Pick a role</Label>
            <div className="flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => applyRole(r)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    role === r.id
                      ? "border-ink bg-ink text-canvas"
                      : "border-hairline bg-canvas text-charcoal hover:border-ink hover:text-ink",
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

        <Field label="Role on the team">
          <Input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="What this person does in the group" />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Model">
            <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="gpt-4o" />
          </Field>
          <Field label={`Temperature — ${temperature.toFixed(1)}`}>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="mt-3 w-full accent-black"
            />
          </Field>
        </div>

        {needsKey && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={editing ? "API key (blank = keep)" : "API key"}>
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
                  color === c ? "scale-110 border-ink" : "border-transparent",
                )}
                style={{ background: c }}
                aria-label={`color ${c}`}
              />
            ))}
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl border border-hairline bg-surface-soft px-3 py-2.5">
          <div>
            <p className="text-sm font-medium text-ink">On the team</p>
            <p className="text-xs text-body">Off = sits out of discussions.</p>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>

        {testResult && (
          <div
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs",
              testResult.ok
                ? "border-hairline bg-surface-soft text-ink"
                : "border-hairline bg-surface-soft text-ink",
            )}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span className="text-charcoal">{testResult.msg}</span>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-hairline bg-surface-soft px-3 py-2 text-xs text-ink">
            {error}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        {needsKey ? (
          <Button variant="secondary" size="sm" onClick={test} disabled={testing}>
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Test connection"}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || !name.trim()}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? "Save" : "Add to team"}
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
