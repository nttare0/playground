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
      className="rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-start gap-3">
        <AgentAvatar
          name={provider.name}
          color={provider.color}
          size={44}
          state={provider.enabled ? "idle" : "idle"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold">{provider.name}</h3>
            <Badge
              variant={provider.enabled ? "success" : "secondary"}
              className="text-[10px]"
            >
              {provider.enabled ? "Active" : "Disabled"}
            </Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">{provider.tagline}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="rounded bg-secondary/60 px-1.5 py-0.5 font-medium uppercase">
              {provider.type}
            </span>
            <span className="font-mono">{provider.model}</span>
            {isSim ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Zap className="h-3 w-3" /> no key needed
              </span>
            ) : provider.hasKey ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <KeyRound className="h-3 w-3" /> key set
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-400">
                <KeyRound className="h-3 w-3" /> no key (will simulate)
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

      <div className="mt-4 grid grid-cols-4 gap-2">
        <Stat icon={<Zap className="h-3 w-3" />} label="Requests" value={formatNumber(u?.requests ?? 0)} />
        <Stat icon={<Cpu className="h-3 w-3" />} label="Tokens" value={formatNumber((u?.inputTokens ?? 0) + (u?.outputTokens ?? 0))} />
        <Stat icon={<Coins className="h-3 w-3" />} label="Est. cost" value={`$${(u?.costUsd ?? 0).toFixed(3)}`} />
        <Stat icon={<span>·</span>} label="Last used" value={u?.lastUsed ? timeAgo(u.lastUsed) : "—"} />
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        {confirming ? (
          <>
            <span className="text-xs text-muted-foreground">Delete?</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
            >
              No
            </Button>
            <Button variant="destructive" size="sm" onClick={onDelete}>
              Yes, delete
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
              className="text-rose-400 hover:bg-rose-500/10"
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
    <div className="rounded-xl border border-border bg-secondary/30 px-2.5 py-2">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-semibold tabular-nums">
        {value}
      </div>
    </div>
  );
}
