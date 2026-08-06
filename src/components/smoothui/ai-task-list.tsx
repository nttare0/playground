"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, CircleDot, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AITaskItem {
  id: string;
  label: string;
  status: "pending" | "running" | "done";
}

export interface AITaskListProps {
  items: AITaskItem[];
  className?: string;
}

export function AITaskList({ items, className }: AITaskListProps) {
  return (
    <ul className={cn("space-y-1.5", className)}>
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 text-sm"
          >
            <TaskIcon status={item.status} />
            <span
              className={cn(
                item.status === "done" ? "text-mute line-through" : "text-charcoal",
              )}
            >
              {item.label}
            </span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function TaskIcon({ status }: { status: AITaskItem["status"] }) {
  if (status === "done")
    return (
      <span className="grid h-4 w-4 place-items-center rounded-full bg-ink text-canvas">
        <Check className="h-3 w-3" />
      </span>
    );
  if (status === "running") return <Loader2 className="h-4 w-4 animate-spin text-charcoal" />;
  return <CircleDot className="h-4 w-4 text-mute" />;
}
