"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Brain, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AIReasoningProps {
  /** The model's reasoning/chain-of-thought text. */
  children: React.ReactNode;
  /** Show a live "Thinking…" label while streaming. */
  thinking?: boolean;
  className?: string;
  defaultOpen?: boolean;
}

/** SmoothUI "AI Reasoning" — a collapsible, dimmed chain-of-thought surface. */
export function AIReasoning({
  children,
  thinking = false,
  className,
  defaultOpen,
}: AIReasoningProps) {
  const [open, setOpen] = React.useState(Boolean(defaultOpen ?? thinking));

  React.useEffect(() => {
    if (thinking) setOpen(true);
  }, [thinking]);

  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-secondary/40 text-sm text-muted-foreground",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <Brain className="h-3.5 w-3.5 text-amber-400" />
        <span className="font-medium text-foreground/80">
          {thinking ? "Thinking…" : "Reasoning"}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="ml-auto">
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/70 px-3 py-2.5 text-[13px] leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
