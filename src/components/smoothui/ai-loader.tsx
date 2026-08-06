"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AILoaderProps {
  className?: string;
  color?: string;
  label?: string;
  size?: "sm" | "md";
}

/** SmoothUI "AI Loader" — three dots that breathe in sequence. */
export function AILoader({
  className,
  color = "#a1a1aa",
  label,
  size = "md",
}: AILoaderProps) {
  const reduce = useReducedMotion();
  const dot = size === "sm" ? "h-1 w-1" : "h-1.5 w-1.5";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="inline-flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={cn("rounded-full", dot)}
            style={{ background: color }}
            animate={reduce ? {} : { opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.16,
            }}
          />
        ))}
      </span>
      {label && <span className="text-xs text-muted-foreground">{label}</span>}
    </span>
  );
}
