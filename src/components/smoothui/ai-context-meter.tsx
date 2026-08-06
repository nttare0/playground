"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AIContextMeterProps {
  /** Current usage (0..max). */
  value: number;
  max?: number;
  className?: string;
  label?: string;
}

/** SmoothUI "AI Context Meter" — a slim, color-shifting capacity bar. */
export function AIContextMeter({
  value,
  max = 100,
  className,
  label,
}: AIContextMeterProps) {
  const pct = Math.max(0, Math.min(1, value / max));
  const color =
    pct > 0.9 ? "#f43f5e" : pct > 0.7 ? "#f59e0b" : "#8b5cf6";
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{label}</span>
          <span className="tabular-nums">{Math.round(pct * 100)}%</span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}
