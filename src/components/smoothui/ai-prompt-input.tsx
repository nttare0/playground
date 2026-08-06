"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Square } from "lucide-react";
import { AIState } from "./ai-core";
import { cn } from "@/lib/utils";

const MAX_ROWS = 8;

export interface AIPromptAttachment {
  id: string;
  name: string;
  size?: number;
}

export interface AIPromptInputProps {
  className?: string;
  disabled?: boolean;
  maxLength?: number;
  onStop?: () => void;
  onSubmit?: (value: string) => void;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  state?: AIState;
  value?: string;
  children?: React.ReactNode;
}

/**
 * Clean composer: a 12px hairline card with an autogrowing textarea and a
 * black pill send/stop control. While streaming, the control inverts.
 */
export function AIPromptInput({
  className,
  disabled = false,
  maxLength,
  onStop,
  onSubmit,
  onValueChange,
  placeholder = "Ask anything…",
  state = "idle",
  value,
  children,
}: AIPromptInputProps) {
  const reduce = useReducedMotion();
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [internal, setInternal] = React.useState("");
  const controlled = value !== undefined;
  const draft = controlled ? value ?? "" : internal;
  const streaming = state === "streaming";
  const canSubmit = draft.trim().length > 0 && !disabled;

  const resize = React.useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const lineH = parseFloat(getComputedStyle(el).lineHeight || "20");
    const maxH = lineH * MAX_ROWS;
    el.style.height = `${Math.min(el.scrollHeight, maxH)}px`;
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
  }, []);

  React.useLayoutEffect(() => {
    if (draft.length === 0 && textareaRef.current) {
      textareaRef.current.style.height = "";
    }
    resize();
  }, [draft, resize]);

  const submit = () => {
    if (streaming) return onStop?.();
    if (!canSubmit) return;
    onSubmit?.(draft.trim());
    if (!controlled) setInternal("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-hairline bg-canvas transition-colors focus-within:border-ink",
        className,
      )}
    >
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => {
          if (!controlled) setInternal(e.target.value);
          onValueChange?.(e.target.value);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={1}
        className="block max-h-[200px] w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-sm leading-relaxed text-ink placeholder:text-mute focus:outline-none"
      />

      <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
        <div className="flex items-center gap-1.5">{children}</div>

        <div className="flex items-center gap-3">
          {maxLength !== undefined && draft.length >= maxLength * 0.8 && (
            <span className="text-xs tabular-nums text-mute">
              {draft.length}/{maxLength}
            </span>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!streaming && !canSubmit}
            aria-label={streaming ? "Stop generating" : "Send message"}
            className={cn(
              "grid h-8 w-8 place-items-center rounded-full transition-colors disabled:opacity-30",
              streaming
                ? "bg-canvas text-ink border border-hairline-strong"
                : "bg-ink text-canvas hover:bg-[hsl(0_0%_4%)]",
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {streaming ? (
                <motion.span
                  key="stop"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.18 }}
                >
                  <Square className="h-3 w-3 fill-current" />
                </motion.span>
              ) : (
                <motion.span
                  key="send"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.18 }}
                >
                  <ArrowUp className="h-4 w-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </div>
  );
}
