"use client";

import { create } from "zustand";
import { nanoid } from "nanoid";
import {
  ArtifactEdit,
  ChatMessage,
  Provider,
  WorkspaceFile,
} from "@/lib/types";
import type { StreamEvent } from "@/lib/orchestrator";

interface ChatState {
  providers: Provider[];
  providersLoading: boolean;

  messages: ChatMessage[];
  files: WorkspaceFile[];
  activeFilePath: string | null;

  isStreaming: boolean;
  /** Provider ids currently mid-turn (drives the live agent panel). */
  activeAgentIds: string[];
  phase: string | null;
  phaseLabel: string | null;
  error: string | null;

  refreshProviders: () => Promise<void>;
  sendTask: (task: string) => Promise<void>;
  stop: () => void;
  openFile: (path: string) => void;
  editFile: (path: string, content: string) => void;
  reset: () => void;
}

let abortController: AbortController | null = null;

const STARTER_FILES: WorkspaceFile[] = [
  {
    path: "README.md",
    language: "markdown",
    content:
      "# Multi-LLM Workspace\n\nGive the team a task. The agents will propose, critique, and synthesize —\nthen write the implementation into this IDE.\n\nTry: *\"Design a rate-limited REST endpoint for posting comments.\"*\n",
  },
];

export const useChat = create<ChatState>((set, get) => ({
  providers: [],
  providersLoading: true,
  messages: [],
  files: STARTER_FILES,
  activeFilePath: "README.md",
  isStreaming: false,
  activeAgentIds: [],
  phase: null,
  phaseLabel: null,
  error: null,

  refreshProviders: async () => {
    set({ providersLoading: true });
    try {
      const res = await fetch("/api/providers");
      const json = await res.json();
      // Endpoint returns { providers: [...] }; be defensive in case the shape
      // ever changes so a malformed response can never crash the UI.
      const providers = Array.isArray(json)
        ? json
        : Array.isArray(json?.providers)
          ? json.providers
          : [];
      set({ providers, providersLoading: false });
    } catch {
      set({ providersLoading: false });
    }
  },

  stop: () => {
    abortController?.abort();
    abortController = null;
    set({ isStreaming: false, activeAgentIds: [], phase: null });
  },

  openFile: (path) => set({ activeFilePath: path }),

  editFile: (path, content) =>
    set((s) => ({
      files: s.files.map((f) => (f.path === path ? { ...f, content } : f)),
    })),

  reset: () =>
    set({
      messages: [],
      files: STARTER_FILES,
      activeFilePath: "README.md",
      phase: null,
      phaseLabel: null,
      error: null,
      activeAgentIds: [],
    }),

  sendTask: async (task) => {
    if (get().isStreaming) return;
    const userMsg: ChatMessage = {
      id: nanoid(),
      role: "user",
      content: task,
      createdAt: Date.now(),
    };
    const history = get().messages;
    set((s) => ({
      messages: [...s.messages, userMsg],
      isStreaming: true,
      error: null,
      phase: null,
      activeAgentIds: [],
    }));

    abortController = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          task,
          history: history.map((m) => ({
            id: m.id,
            role: m.role,
            providerName: m.providerName,
            phase: m.phase,
            content: m.content,
          })),
        }),
        signal: abortController.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Chat failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const event = JSON.parse(trimmed) as StreamEvent;
            applyEvent(event, set, get);
          } catch {
            /* ignore malformed line */
          }
        }
      }
      // flush
      if (buffer.trim()) {
        try {
          applyEvent(JSON.parse(buffer.trim()), set, get);
        } catch {
          /* ignore */
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        set({ isStreaming: false, phase: null });
      } else {
        set({ isStreaming: false, error: (err as Error).message, phase: null });
      }
    } finally {
      abortController = null;
      set({ isStreaming: false, activeAgentIds: [], phase: null });
    }
  },
}));

/* ----------------------------- event reducers ----------------------------- */

type SetFn = (
  partial:
    | Partial<ChatState>
    | ((s: ChatState) => Partial<ChatState>),
) => void;
type GetFn = () => ChatState;

function applyEvent(
  event: StreamEvent,
  set: SetFn,
  get: GetFn,
) {
  switch (event.type) {
    case "phase":
      set({ phase: event.phase, phaseLabel: event.label });
      set((s) => ({
        messages: [
          ...s.messages,
          {
            id: nanoid(),
            role: "system",
            content: event.label,
            createdAt: Date.now(),
          },
        ],
      }));
      break;

    case "start": {
      const msg: ChatMessage = {
        id: event.messageId,
        role: "assistant",
        providerId: event.providerId,
        providerName: event.providerName,
        providerColor: event.providerColor,
        phase: event.phase,
        kind: event.kind,
        content: "",
        streaming: true,
        createdAt: Date.now(),
      };
      set((s) => ({
        messages: [...s.messages, msg],
        activeAgentIds: [...s.activeAgentIds, event.providerId],
      }));
      break;
    }

    case "reasoning":
      set((s) => ({
        messages: s.messages.map((m) =>
          m.id === event.messageId
            ? { ...m, reasoning: (m.reasoning ?? "") + event.text }
            : m,
        ),
      }));
      break;

    case "delta":
      set((s) => ({
        messages: s.messages.map((m) =>
          m.id === event.messageId
            ? { ...m, content: m.content + event.text }
            : m,
        ),
      }));
      break;

    case "artifact":
      addArtifact(event.messageId, event.artifact, set, get);
      break;

    case "end":
      set((s) => ({
        messages: s.messages.map((m) =>
          m.id === event.messageId ? { ...m, streaming: false } : m,
        ),
        activeAgentIds: s.activeAgentIds.filter(
          (id) => id !== get().messages.find((m) => m.id === event.messageId)?.providerId,
        ),
      }));
      break;

    case "error":
      set({ error: event.message, isStreaming: false });
      break;

    case "done":
      set({ isStreaming: false, phase: null, activeAgentIds: [] });
      // Refresh providers so the admin's usage reflects this run, and so the
      // workspace can show updated "fellBack" badges if any.
      void get().refreshProviders();
      break;
  }
}

function addArtifact(
  messageId: string,
  artifact: ArtifactEdit,
  set: SetFn,
  get: GetFn,
) {
  set((s) => ({
    messages: s.messages.map((m) =>
      m.id === messageId
        ? { ...m, artifacts: [...(m.artifacts ?? []), artifact] }
        : m,
    ),
    files: upsertFile(s.files, artifact),
    activeFilePath: artifact.path,
  }));
  void get();
}

function upsertFile(
  files: WorkspaceFile[],
  artifact: ArtifactEdit,
): WorkspaceFile[] {
  const existing = files.find((f) => f.path === artifact.path);
  if (existing) {
    return files.map((f) =>
      f.path === artifact.path ? { ...f, content: artifact.content } : f,
    );
  }
  return [...files, { path: artifact.path, language: artifact.language, content: artifact.content }];
}
