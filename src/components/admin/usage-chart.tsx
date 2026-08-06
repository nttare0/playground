"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface UsageRow {
  id: string;
  name: string;
  color: string;
  requests: number;
  costUsd: number;
}

/** Neutral horizontal bars — ink fills on hairline tracks. */
export function UsageBars({
  rows,
  metric,
}: {
  rows: UsageRow[];
  metric: "requests" | "costUsd";
}) {
  const max = Math.max(1, ...rows.map((r) => r[metric]));
  const sorted = [...rows].sort((a, b) => b[metric] - a[metric]);

  if (sorted.every((r) => r[metric] === 0)) {
    return (
      <p className="py-6 text-center text-xs text-mute">
        No usage yet — run a task in the workspace.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((r) => {
        const pct = (r[metric] / max) * 100;
        return (
          <div key={r.id}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-ink">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: r.color }}
                />
                {r.name}
              </span>
              <span className="tabular-nums text-mute">
                {metric === "costUsd" ? `$${r.costUsd.toFixed(4)}` : r.requests}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-soft">
              <motion.div
                className={cn("h-full rounded-full bg-ink")}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: "spring", stiffness: 90, damping: 18 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
