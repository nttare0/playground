"use client";

import { useMemo } from "react";
import { Eraser, Users } from "lucide-react";
import { AIConversation } from "@/components/smoothui/ai-conversation";
import { AIPromptInput } from "@/components/smoothui/ai-prompt-input";
import { AIMessage } from "@/components/smoothui/ai-message";
import { Button } from "@/components/ui/button";
import { useChat } from "@/store/chat";

const SUGGESTIONS = [
  "Design a rate-limited REST endpoint for posting comments.",
  "Write a merge sort that handles empty and single-element inputs.",
  "Build an accessible React form component with validation.",
  "Plan a CLI that converts a CSV into JSON with error reporting.",
];

export function ChatPanel() {
  const messages = useChat((s) => s.messages);
  const isStreaming = useChat((s) => s.isStreaming);
  const error = useChat((s) => s.error);
  const sendTask = useChat((s) => s.sendTask);
  const stop = useChat((s) => s.stop);
  const openFile = useChat((s) => s.openFile);
  const reset = useChat((s) => s.reset);
  const activeAgents = useChat((s) => s.activeAgentIds).length;

  // contentKey changes as messages grow or stream → keeps us pinned to bottom.
  const contentKey = useMemo(
    () => [messages.length, messages.reduce((n, m) => n + m.content.length, 0)],
    [messages],
  );

  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Users className="h-4 w-4 text-primary" />
          Team discussion
        </div>
        {hasMessages && (
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className="text-muted-foreground"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 px-4 pt-4">
        {!hasMessages ? (
          <EmptyState onPick={(t) => sendTask(t)} />
        ) : (
          <AIConversation contentKey={contentKey} className="h-full">
            <div className="space-y-5 pb-4">
              {messages.map((m) => (
                <AIMessage
                  key={m.id}
                  role={m.role}
                  providerId={m.providerId}
                  providerName={m.providerName}
                  providerColor={m.providerColor}
                  phase={m.phase}
                  kind={m.kind}
                  reasoning={m.reasoning}
                  streaming={m.streaming}
                  artifacts={m.artifacts}
                  createdAt={m.createdAt}
                  onOpenArtifact={openFile}
                >
                  {m.content}
                </AIMessage>
              ))}
            </div>
          </AIConversation>
        )}
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="p-4 pt-2">
        <AIPromptInput
          state={isStreaming ? "streaming" : "idle"}
          onSubmit={(v) => sendTask(v)}
          onStop={stop}
          placeholder="Give the team a task — they'll discuss it and ship code…"
          maxLength={4000}
        >
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-secondary/40 px-2 py-1 text-[11px] text-muted-foreground">
            <Users className="h-3 w-3" />
            {activeAgents > 0 ? (
              <span className="text-primary">{activeAgents} speaking</span>
            ) : (
              <span>all agents respond</span>
            )}
          </div>
        </AIPromptInput>
        <p className="mt-2 px-1 text-[11px] text-muted-foreground">
          Enter sends · Shift+Enter for a new line. Each task triggers a full
          propose → critique → synthesize round.
        </p>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (t: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="max-w-md">
        <h3 className="text-lg font-semibold tracking-tight">
          Put a problem in front of the team
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Every enabled agent proposes an approach, then they critique each other
          and one synthesizes a final answer — with working code written into the
          IDE on the right.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => onPick(s)}
              className="rounded-xl border border-border bg-card/60 px-3 py-2 text-left text-xs text-foreground/80 transition-colors hover:border-primary/40 hover:bg-secondary"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
