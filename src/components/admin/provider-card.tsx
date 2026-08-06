"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Coins, Cpu, KeyRound, Pencil, Trash2, Zap } from "lucide-react";
import { AgentAvatar } from "@/components/smoothui/agent-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Provider, UsageStat } from "@/lib/types";
import { formatNumber, timeAgo } from "@/lib/utils";

export interface ProviderRow extends Provider {
  hasKey?: boolean;
  usage?: UsageStat;
}

/** A team member card — the "person" with a role + their contribution stats. */
export function ProviderCard({
  provider,
  onEdit,
  onToggle,
  onDelete,
}: {
  provider: ProviderRow;
  onEdit: () => void;
  onToggle: (enabled: boolean) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const u = provider.usage;
  const isSim = provider.type === "simulated";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-hairline bg-canvas p-5"
    >
      <div className="flex items-start gap-3">
        <AgentAvatar name={provider.name} color={provider.color} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-[15px] font-semibold">
              {provider.name}
            </h3>
            <Badge variant={provider.enabled ? "dark" : "secondary"} className="text-[10px]">
              {provider.enabled ? "On the team" : "Off"}
            </Badge>
          </div>
          <p className="truncate text-xs text-body">{provider.tagline}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-mute">
            <span className="rounded-full bg-surface-soft px-1.5 py-0.5 font-medium uppercase">
              {provider.type}
            </span>
            <span className="font-mono">{provider.model}</span>
            {isSim ? (
              <span className="inline-flex items-center gap-1">· no key needed</span>
            ) : provider.hasKey ? (
              <span className="inline-flex items-center gap-1">
                <KeyRound className="h-3 w-3" /> key set
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <KeyRound className="h-3 w-3" /> no key · simulates
              </span>
            )}
          </div>
        </div>
        <Switch
          checked={provider.enabled}
          onCheckedChange={onToggle}
          aria-label={`Toggle ${provider.name}`}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat icon={<Zap className="h-3 w-3" />} label="Requests" value={formatNumber(u?.requests ?? 0)} />
        <Stat icon={<Cpu className="h-3 w-3" />} label="Tokens" value={formatNumber((u?.inputTokens ?? 0) + (u?.outputTokens ?? 0))} />
        <Stat icon={<Coins className="h-3 w-3" />} label="Cost" value={`$${(u?.costUsd ?? 0).toFixed(3)}`} />
        <Stat icon={<span>·</span>} label="Last used" value={u?.lastUsed ? timeAgo(u.lastUsed) : "—"} />
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        {confirming ? (
          <>
            <span className="text-xs text-mute">Remove from team?</span>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={onDelete}>
              Remove
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-charcoal hover:bg-surface-soft"
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-hairline bg-surface-soft px-2.5 py-2">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-mute">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-semibold tabular-nums text-ink">
        {value}
      </div>
    </div>
  );
}
