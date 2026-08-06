"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AIContextMeterProps {
  value: number;
  max?: number;
  className?: string;
  label?: string;
}

/** Slim ink capacity bar on a hairline track. */
export function AIContextMeter({
  value,
  max = 100,
  className,
  label,
}: AIContextMeterProps) {
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1 flex items-center justify-between text-[11px] text-mute">
          <span>{label}</span>
          <span className="tabular-nums">{Math.round(pct * 100)}%</span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-soft">
        <motion.div
          className="h-full rounded-full bg-ink"
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}
