"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AILoaderProps {
  className?: string;
  label?: string;
  size?: "sm" | "md";
}

/** Three dots that breathe in sequence — ink on canvas. */
export function AILoader({
  className,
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
            className={cn("rounded-full bg-mute", dot)}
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
      {label && <span className="text-xs text-mute">{label}</span>}
    </span>
  );
}
