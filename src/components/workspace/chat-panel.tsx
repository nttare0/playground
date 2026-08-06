"use client";

import { useMemo } from "react";
import { Eraser } from "lucide-react";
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
  const providers = useChat((s) => s.providers);
  const activeCount = useChat((s) => s.activeAgentIds).length;

  const contentKey = useMemo(
    () => [messages.length, messages.reduce((n, m) => n + m.content.length, 0)],
    [messages],
  );

  const hasMessages = messages.length > 0;
  const enabledCount = providers.filter((p) => p.enabled).length;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5 sm:px-6">
        <h2 className="font-display text-sm font-semibold">Team discussion</h2>
        {hasMessages && (
          <Button variant="ghost" size="sm" onClick={reset} className="text-body">
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 px-4 pt-6 sm:px-6">
        {!hasMessages ? (
          <EmptyState
            onPick={(t) => sendTask(t)}
            teamSize={enabledCount}
          />
        ) : (
          <AIConversation contentKey={contentKey} className="h-full">
            <div className="space-y-6 pb-6">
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
        <div className="mx-4 mb-2 rounded-xl border border-hairline bg-surface-soft px-3 py-2 text-xs text-ink sm:mx-6">
          {error}
        </div>
      )}

      <div className="px-4 pb-4 pt-2 sm:px-6">
        <AIPromptInput
          state={isStreaming ? "streaming" : "idle"}
          onSubmit={(v) => sendTask(v)}
          onStop={stop}
          placeholder="Give the team a task…"
          maxLength={4000}
        >
          <span className="rounded-full border border-hairline bg-surface-soft px-2.5 py-1 text-[11px] text-charcoal">
            {activeCount > 0 ? (
              <span className="text-ink">{activeCount} working</span>
            ) : (
              `${enabledCount} will respond`
            )}
          </span>
        </AIPromptInput>
        <p className="mt-2 px-1 text-[11px] text-mute">
          Enter sends · Shift+Enter for a new line. Each task runs a full propose → critique → synthesize round.
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  onPick,
  teamSize,
}: {
  onPick: (t: string) => void;
  teamSize: number;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-2 text-center">
      <div className="max-w-md">
        <h3 className="font-display text-display-xl font-semibold tracking-tight text-balance">
          Put a problem in front of the team
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-body">
          {teamSize} {teamSize === 1 ? "agent is" : "agents are"} ready. Each one
          proposes an approach, they critique one another, and a synthesizer ships
          the final code into the IDE.
        </p>

        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-soft px-3 py-1.5">
          <span className="font-mono text-xs text-charcoal">
            team.run("your task")
          </span>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => onPick(s)}
              className="rounded-full border border-hairline bg-canvas px-3.5 py-2 text-left text-xs text-charcoal transition-colors hover:border-ink hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
