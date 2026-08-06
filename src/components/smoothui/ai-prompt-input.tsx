"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import { ArrowUp, Paperclip, Square, X } from "lucide-react";
import { AIState, getAIStateAccentColor } from "./ai-core";
import { cn } from "@/lib/utils";

const MAX_ROWS = 8;
const COUNTER_VISIBLE_RATIO = 0.8;

const SPRING: Transition = { type: "spring", bounce: 0.1, duration: 0.25 };

export interface AIPromptAttachment {
  id: string;
  name: string;
  size?: number;
}

export interface AIPromptInputProps {
  attachments?: AIPromptAttachment[];
  /** Toolbar controls (model picker, mode toggles) on the left. */
  children?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  maxLength?: number;
  onAttach?: () => void;
  onRemoveAttachment?: (id: string) => void;
  onStop?: () => void;
  onSubmit?: (value: string) => void;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  state?: AIState;
  value?: string;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * SmoothUI "AI Prompt Input" — autogrowing composer with attachment chips,
 * a character counter that appears past 80%, and a genuine send→stop morph.
 */
export function AIPromptInput({
  attachments = [],
  children,
  className,
  disabled = false,
  maxLength,
  onAttach,
  onRemoveAttachment,
  onStop,
  onSubmit,
  onValueChange,
  placeholder = "Ask anything…",
  state = "idle",
  value,
}: AIPromptInputProps) {
  const reduce = useReducedMotion();
  const accent = getAIStateAccentColor(state, "transparent");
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

  const counterVisible =
    maxLength !== undefined && draft.length >= maxLength * COUNTER_VISIBLE_RATIO;

  return (
    <div
      className={cn(
        "relative rounded-2xl border bg-card/80 backdrop-blur transition-shadow",
        "border-border focus-within:shadow-lg",
        className,
      )}
      style={accent !== "transparent" ? { boxShadow: `0 0 0 1px ${accent}` } : undefined}
    >
      <AnimatePresence>
        {attachments.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden px-3 pt-3"
          >
            <div className="flex flex-wrap gap-2">
              {attachments.map((a, i) => (
                <motion.span
                  key={a.id}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...SPRING, delay: i * 0.035 }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-2 py-1 text-xs"
                >
                  <Paperclip className="h-3 w-3 text-muted-foreground" />
                  <span className="max-w-[160px] truncate">{a.name}</span>
                  {a.size !== undefined && (
                    <span className="text-muted-foreground">{formatSize(a.size)}</span>
                  )}
                  {onRemoveAttachment && (
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(a.id)}
                      className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      aria-label={`Remove ${a.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </motion.span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
        className="block max-h-[200px] w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
      />

      <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
        <div className="flex items-center gap-1.5">
          {onAttach && (
            <button
              type="button"
              onClick={onAttach}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Attach file"
            >
              <Paperclip className="h-4 w-4" />
            </button>
          )}
          {children}
        </div>

        <div className="flex items-center gap-3">
          {counterVisible && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {draft.length}
              {maxLength ? `/${maxLength}` : ""}
            </span>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!streaming && !canSubmit}
            aria-label={streaming ? "Stop generating" : "Send message"}
            className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground transition-all hover:opacity-90 disabled:opacity-30"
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
