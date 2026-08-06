"use client";

import * as React from "react";
import { motion } from "motion/react";
import { FileCode2, Sparkles } from "lucide-react";
import { AgentAvatar } from "./agent-avatar";
import { AILoader } from "./ai-loader";
import { AIReasoning } from "./ai-reasoning";
import { Badge } from "@/components/ui/badge";
import { AgentKind, ArtifactEdit } from "@/lib/types";
import { clockTime } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface AIMessageProps {
  role: "user" | "assistant" | "system";
  children: React.ReactNode;
  providerName?: string;
  providerColor?: string;
  providerId?: string;
  phase?: string;
  kind?: AgentKind;
  reasoning?: string;
  streaming?: boolean;
  artifacts?: ArtifactEdit[];
  onOpenArtifact?: (path: string) => void;
  createdAt?: number;
  className?: string;
}

const KIND_BADGE: Partial<Record<AgentKind, { label: string; cls: string }>> = {
  proposer: { label: "Proposal", cls: "bg-violet-500/15 text-violet-300" },
  critic: { label: "Critique", cls: "bg-amber-500/15 text-amber-300" },
  synthesizer: { label: "Synthesis", cls: "bg-emerald-500/15 text-emerald-300" },
};

export function AIMessage({
  role,
  children,
  providerName,
  providerColor = "#a1a1aa",
  phase,
  kind,
  reasoning,
  streaming,
  artifacts,
  onOpenArtifact,
  createdAt,
  className,
}: AIMessageProps) {
  const text = typeof children === "string" ? children : "";

  if (role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn("flex justify-end", className)}
      >
        <div className="max-w-[78%] rounded-2xl rounded-br-md border border-border bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-sm">
          <FormattedText text={text} />
        </div>
      </motion.div>
    );
  }

  if (role === "system") {
    return (
      <div className={cn("flex justify-center", className)}>
        <div className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-center text-xs text-muted-foreground">
          {text || children}
        </div>
      </div>
    );
  }

  const kb = kind ? KIND_BADGE[kind] : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      className={cn("flex gap-3", className)}
    >
      <AgentAvatar
        name={providerName ?? "AI"}
        color={providerColor}
        state={streaming ? "streaming" : "idle"}
        size={36}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {providerName ?? "Assistant"}
          </span>
          {kb && (
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", kb.cls)}>
              {kb.label}
            </span>
          )}
          {phase && kind !== "synthesizer" && (
            <Badge variant="secondary" className="text-[10px]">
              {phase}
            </Badge>
          )}
          {createdAt && (
            <span className="text-[11px] text-muted-foreground">{clockTime(createdAt)}</span>
          )}
        </div>

        {reasoning && (
          <AIReasoning className="mt-2" thinking={streaming && text.length === 0}>
            {reasoning}
          </AIReasoning>
        )}

        <div className="mt-2 text-sm leading-relaxed text-foreground/90">
          {text.length === 0 && streaming ? (
            <AILoader color={providerColor} label="composing…" />
          ) : (
            <FormattedText text={text} />
          )}
        </div>

        {streaming && text.length > 0 && (
          <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-full" style={{ background: providerColor }} />
        )}

        {artifacts && artifacts.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {artifacts.map((a) => (
              <button
                key={a.path}
                onClick={() => onOpenArtifact?.(a.path)}
                className="group inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/40 px-2.5 py-1.5 text-xs transition-colors hover:border-primary/40 hover:bg-secondary"
              >
                <FileCode2 className="h-3.5 w-3.5 text-primary" />
                <span className="font-mono">{a.path}</span>
                <Sparkles className="h-3 w-3 text-amber-400 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* --------------------------- mini markdown render ------------------------- */

function FormattedText({ text }: { text: string }) {
  if (!text) return null;
  const parts = text.split(/```/);
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre
            key={i}
            className="my-2 overflow-x-auto rounded-xl border border-border bg-background/80 p-3 text-[13px] leading-relaxed"
          >
            <code className="font-mono">{stripLang(part)}</code>
          </pre>
        ) : (
          <InlineText key={i} text={part} />
        ),
      )}
    </span>
  );
}

function stripLang(code: string) {
  // remove a leading language tag like "ts\n"
  return code.replace(/^[a-zA-Z0-9]+\n/, "");
}

function InlineText({ text }: { text: string }) {
  // Render inline `code` spans and **bold**.
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.startsWith("`") && t.endsWith("`")) {
          return (
            <code key={i} className="rounded bg-secondary px-1 py-0.5 font-mono text-[12px]">
              {t.slice(1, -1)}
            </code>
          );
        }
        if (t.startsWith("**") && t.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-foreground">
              {t.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={i}>{t}</React.Fragment>;
      })}
    </>
  );
}
