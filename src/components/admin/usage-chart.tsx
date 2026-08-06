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

/** Horizontal bar chart of per-provider request share. */
export function UsageBars({
  rows,
  metric,
}: {
  rows: UsageRow[];
  metric: "requests" | "costUsd";
}) {
  const max = Math.max(1, ...rows.map((r) => r[metric]));
  const sorted = [...rows].sort((a, b) => b[metric] - a[metric]);

  return (
    <div className="space-y-3">
      {sorted.map((r) => {
        const pct = (r[metric] / max) * 100;
        return (
          <div key={r.id}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ background: r.color }}
                />
                {r.name}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {metric === "costUsd"
                  ? `$${r.costUsd.toFixed(4)}`
                  : r.requests}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <motion.div
                className={cn("h-full rounded-full")}
                style={{ background: r.color }}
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
