"use client";

import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AIDiffProps {
  path?: string;
  lines: string[];
  className?: string;
}

/** All-additions diff rendered on the inverted dark surface. */
export function AIDiff({ path, lines, className }: AIDiffProps) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-white/10 surface-dark", className)}>
      {path && (
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span className="font-mono">{path}</span>
          <span className="ml-auto opacity-70">{lines.length} lines added</span>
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
            <span className="select-none opacity-60">+</span>
            <span className="whitespace-pre-wrap break-words">{line || " "}</span>
          </motion.div>
        ))}
      </pre>
    </div>
  );
}
