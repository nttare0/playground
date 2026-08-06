"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AIConversationProps {
  children: React.ReactNode;
  /** Change this whenever content grows so we can re-pin to the bottom. */
  contentKey?: React.DependencyList;
  className?: string;
}

const PIN_THRESHOLD = 48;

/**
 * SmoothUI "AI Conversation" — a thread scroll container that follows the
 * bottom only while the reader is already there, and offers a jump-to-latest
 * pill the moment they scroll up.
 */
export function AIConversation({
  children,
  contentKey,
  className,
}: AIConversationProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = React.useState(true);
  const [showJump, setShowJump] = React.useState(false);
  const reduce = useReducedMotion();

  const isAtBottom = React.useCallback(() => {
    const el = ref.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < PIN_THRESHOLD;
  }, []);

  const scrollToBottom = React.useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const el = ref.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : behavior });
      setPinned(true);
      setShowJump(false);
    },
    [reduce],
  );

  const onScroll = React.useCallback(() => {
    const atBottom = isAtBottom();
    setPinned(atBottom);
    setShowJump(!atBottom);
  }, [isAtBottom]);

  // Pin on content growth via a ResizeObserver — never flashes old position.
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (pinned) {
        el.scrollTop = el.scrollHeight; // instant during layout
      }
    });
    ro.observe(el);
    for (const node of Array.from(el.children)) ro.observe(node);
    return () => ro.disconnect();
  }, [pinned, contentKey]);

  // Re-evaluate when content changes.
  React.useEffect(() => {
    if (pinned) scrollToBottom("auto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, contentKey);

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain"
      >
        {children}
      </div>

      <AnimatePresence>
        {showJump && (
          <motion.button
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
            onClick={() => scrollToBottom("smooth")}
            className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur hover:bg-card"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            Jump to latest
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
