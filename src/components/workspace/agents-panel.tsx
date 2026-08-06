"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import Link from "next/link";
import { AgentAvatar } from "@/components/smoothui/agent-avatar";
import { useChat } from "@/store/chat";
import { cn } from "@/lib/utils";

/** The team roster — the "people" who collaborate on each task. */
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
      <div className="flex items-baseline justify-between px-4 py-3">
        <h2 className="font-display text-sm font-semibold">The team</h2>
        <span className="text-xs text-mute">
          {enabled.length} {enabled.length === 1 ? "member" : "members"}
        </span>
      </div>

      {phaseLabel && isStreaming && (
        <div className="mx-4 mb-2 rounded-full border border-hairline bg-surface-soft px-3 py-1.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
            </span>
            <span className="font-medium text-ink">{phaseLabel}</span>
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
                      ? "border-ink bg-surface-soft"
                      : "border-transparent hover:bg-surface-soft",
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
                      <span className="truncate font-display text-sm font-semibold">
                        {p.name}
                      </span>
                    </div>
                    <p className="truncate text-xs text-body">
                      {isActive ? "contributing…" : p.tagline}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {disabled.length > 0 && (
            <div className="mt-3 border-t border-hairline pt-3">
              <p className="px-1 pb-1 text-[10px] uppercase tracking-wide text-mute">
                Off the team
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

        {loading && <p className="px-2 py-4 text-xs text-mute">Loading…</p>}

        <Link
          href="/admin"
          className="mt-4 flex items-center justify-center gap-1.5 rounded-full border border-dashed border-hairline-strong px-3 py-2 text-xs font-medium text-body transition-colors hover:border-ink hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
          Manage the team
        </Link>
      </div>
    </div>
  );
}
