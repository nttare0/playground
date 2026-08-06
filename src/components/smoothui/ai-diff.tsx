"use client";

import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AIDiffProps {
  /** A path/label for the file being written. */
  path?: string;
  /** Lines of the new file. Rendered as additions. */
  lines: string[];
  className?: string;
}

/** SmoothUI "AI Diff" — a compact all-additions view of a freshly written file. */
export function AIDiff({ path, lines, className }: AIDiffProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-emerald-500/25 bg-background/70",
        className,
      )}
    >
      {path && (
        <div className="flex items-center gap-2 border-b border-border/60 bg-secondary/40 px-3 py-1.5 text-xs">
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-mono">{path}</span>
          <span className="ml-auto text-emerald-400">{lines.length} lines added</span>
        </div>
      )}
      <pre className="max-h-[300px] overflow-auto p-3 text-[12.5px] leading-relaxed">
        {lines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: Math.min(i * 0.012, 0.6) }}
            className="flex gap-2 font-mono"
          >
            <span className="select-none text-emerald-500/70">+</span>
            <span className="whitespace-pre-wrap break-words text-foreground/90">
              {line || " "}
            </span>
          </motion.div>
        ))}
      </pre>
    </div>
  );
}
