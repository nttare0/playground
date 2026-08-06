"use client";

import * as React from "react";
import { motion } from "motion/react";
import { FileCode2 } from "lucide-react";
import { AgentAvatar } from "./agent-avatar";
import { AILoader } from "./ai-loader";
import { AIReasoning } from "./ai-reasoning";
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

const KIND_LABEL: Partial<Record<AgentKind, string>> = {
  proposer: "proposes",
  critic: "critiques",
  synthesizer: "synthesizes",
};

export function AIMessage({
  role,
  children,
  providerName,
  providerColor,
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
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn("flex justify-end", className)}
      >
        <div className="max-w-[80%] rounded-full bg-ink px-4 py-2.5 text-sm text-canvas">
          <FormattedText text={text} />
        </div>
      </motion.div>
    );
  }

  if (role === "system") {
    return (
      <div className={cn("flex justify-center py-1", className)}>
        <div className="rounded-full border border-hairline bg-surface-soft px-3 py-1 text-center text-[11px] font-medium uppercase tracking-wide text-mute">
          {text || children}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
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
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-display text-sm font-semibold text-ink">
            {providerName ?? "Assistant"}
          </span>
          {kind && (
            <span className="text-[11px] text-mute">
              {KIND_LABEL[kind]}
              {phase && kind !== "synthesizer" ? ` · ${phase}` : ""}
            </span>
          )}
          {createdAt && (
            <span className="text-[11px] text-mute">{clockTime(createdAt)}</span>
          )}
        </div>

        {reasoning && (
          <AIReasoning className="mt-1.5" thinking={streaming && text.length === 0}>
            {reasoning}
          </AIReasoning>
        )}

        <div className="mt-1.5 text-[15px] leading-relaxed text-charcoal">
          {text.length === 0 && streaming ? (
            <AILoader label="composing…" />
          ) : (
            <FormattedText text={text} />
          )}
        </div>

        {streaming && text.length > 0 && (
          <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse rounded-full bg-ink align-middle" />
        )}

        {artifacts && artifacts.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {artifacts.map((a) => (
              <button
                key={a.path}
                onClick={() => onOpenArtifact?.(a.path)}
                className="group inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-soft px-3 py-1.5 text-xs transition-colors hover:border-ink"
              >
                <FileCode2 className="h-3.5 w-3.5 text-charcoal group-hover:text-ink" />
                <span className="font-mono">{a.path}</span>
                <span className="text-mute group-hover:text-charcoal">→ open in IDE</span>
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
            className="my-2 overflow-x-auto rounded-md border border-hairline bg-surface-soft p-3 text-[13px] leading-relaxed"
          >
            <code className="font-mono text-ink">{stripLang(part)}</code>
          </pre>
        ) : (
          <InlineText key={i} text={part} />
        ),
      )}
    </span>
  );
}

function stripLang(code: string) {
  return code.replace(/^[a-zA-Z0-9]+\n/, "");
}

function InlineText({ text }: { text: string }) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {tokens.map((t, i) => {
        if (t.startsWith("`") && t.endsWith("`")) {
          return (
            <code key={i} className="rounded-md bg-surface-soft px-1.5 py-0.5 font-mono text-[12px] text-ink">
              {t.slice(1, -1)}
            </code>
          );
        }
        if (t.startsWith("**") && t.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-ink">
              {t.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={i}>{t}</React.Fragment>;
      })}
    </>
  );
}
