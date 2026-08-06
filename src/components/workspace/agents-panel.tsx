"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bot, Plus } from "lucide-react";
import Link from "next/link";
import { AgentAvatar } from "@/components/smoothui/agent-avatar";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/store/chat";
import { cn } from "@/lib/utils";

export function AgentsPanel() {
  const providers = useChat((s) => s.providers);
  const loading = useChat((s) => s.providersLoading);
  const activeAgentIds = useChat((s) => s.activeAgentIds);
  const isStreaming = useChat((s) => s.isStreaming);
  const phaseLabel = useChat((s) => s.phaseLabel);

  const enabled = providers.filter((p) => p.enabled);
  const disabled = providers.filter((p) => !p.enabled);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Agents</h2>
          <Badge variant="secondary" className="text-[10px]">
            {enabled.length} active
          </Badge>
        </div>
      </div>

      {phaseLabel && isStreaming && (
        <div className="mx-4 mb-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="font-medium text-primary">{phaseLabel}</span>
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 scrollbar-thin">
        <div className="space-y-1">
          <AnimatePresence initial={false}>
            {enabled.map((p) => {
              const isActive = activeAgentIds.includes(p.id);
              return (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                    isActive
                      ? "border-primary/40 bg-primary/10"
                      : "border-transparent hover:bg-secondary/50",
                  )}
                >
                  <AgentAvatar
                    name={p.name}
                    color={p.color}
                    state={isActive ? "streaming" : "idle"}
                    size={34}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{p.name}</span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide"
                        style={{ background: `${p.color}22`, color: p.color }}
                      >
                        {p.type}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {isActive ? "contributing…" : p.tagline}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {disabled.length > 0 && (
            <div className="mt-3 border-t border-border/60 pt-3">
              <p className="px-1 pb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                Disabled
              </p>
              {disabled.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 opacity-50"
                >
                  <AgentAvatar name={p.name} color={p.color} size={28} />
                  <span className="truncate text-sm">{p.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <p className="px-2 py-4 text-xs text-muted-foreground">Loading agents…</p>
        )}

        <Link
          href="/admin"
          className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
          Manage models in Admin
        </Link>
      </div>
    </div>
  );
}
