/**
 * Shared types for the multi-LLM research & coding workspace.
 */

/** The kind of provider backend that actually generates completions. */
export type ProviderType =
  | "claude"
  | "openai"
  | "gemini"
  | "openai-compatible"
  | "simulated";

export interface Provider {
  id: string;
  name: string;
  /** Machine backend. `simulated` needs no key and always works. */
  type: ProviderType;
  /** e.g. claude-3-5-sonnet-20241022, gpt-4o, gemini-1.5-pro */
  model: string;
  /** Server-stored secret. Never sent to the client in full. */
  apiKey?: string;
  /** Override the API base URL (for proxies / Azure / OpenAI-compatible). */
  baseUrl?: string;
  /** Tailwind-friendly hex identity color. */
  color: string;
  /** Short label shown under the name. */
  tagline: string;
  enabled: boolean;
  /** Weight in round-robin / cost ranking. */
  temperature: number;
  createdAt: number;
}

/** Roles in the shared conversation thread. */
export type Role = "user" | "assistant" | "system";

export type AgentKind = "proposer" | "critic" | "synthesizer";

export interface ChatMessage {
  id: string;
  role: Role;
  /** Which provider produced this (for assistant messages). */
  providerId?: string;
  providerName?: string;
  providerColor?: string;
  /** Round within the orchestration. */
  phase?: string;
  content: string;
  /** Optional reasoning shown collapsed. */
  reasoning?: string;
  /** Files this message created/edited. */
  artifacts?: ArtifactEdit[];
  kind?: AgentKind;
  createdAt: number;
  /** True when the message is still being streamed. */
  streaming?: boolean;
}

export interface ArtifactEdit {
  path: string;
  language: string;
  /** A short description of what changed. */
  summary: string;
  /** Full file content after the edit. */
  content: string;
}

export interface UsageStat {
  providerId: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  /** Estimated cost in USD. */
  costUsd: number;
  lastUsed: number;
  errors: number;
}

export interface StoreShape {
  providers: Provider[];
  usage: Record<string, UsageStat>;
}

/** Per-provider pricing used to estimate cost (USD per 1M tokens). */
export const PRICING: Record<
  ProviderType,
  { input: number; output: number }
> = {
  claude: { input: 3, output: 15 },
  openai: { input: 2.5, output: 10 },
  gemini: { input: 1.25, output: 5 },
  "openai-compatible": { input: 0.15, output: 0.6 },
  simulated: { input: 0, output: 0 },
};

/** A workspace file kept in the IDE panel. */
export interface WorkspaceFile {
  path: string;
  language: string;
  content: string;
}
