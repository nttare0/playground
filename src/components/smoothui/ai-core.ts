/**
 * Shared AI-state model used across the SmoothUI-style AI components.
 * Mirrors the SmoothUI convention of a single `AIState` driving accent color
 * and motion across every chat surface.
 */

export type AIState = "idle" | "thinking" | "streaming" | "done" | "error";

export const AI_STATE_ACCENT: Record<AIState, string> = {
  idle: "transparent",
  thinking: "oklch(0.78 0.16 70)", // amber
  streaming: "oklch(0.7 0.17 280)", // violet
  done: "oklch(0.75 0.16 155)", // emerald
  error: "oklch(0.68 0.2 25)", // rose
};

export const AI_STATE_ACCENT_HEX: Record<AIState, string> = {
  idle: "transparent",
  thinking: "#f59e0b",
  streaming: "#8b5cf6",
  done: "#10b981",
  error: "#f43f5e",
};

export const AI_STATE_LABEL: Record<AIState, string> = {
  idle: "Idle",
  thinking: "Thinking",
  streaming: "Streaming",
  done: "Done",
  error: "Error",
};

export function getAIStateAccentColor(state: AIState, fallback = "transparent") {
  return state === "idle" ? fallback : AI_STATE_ACCENT[state];
}

export function getAIStateMotion(state: AIState): {
  active: boolean;
  speed: number;
} {
  switch (state) {
    case "thinking":
      return { active: true, speed: 1.1 };
    case "streaming":
      return { active: true, speed: 0.9 };
    case "done":
      return { active: false, speed: 0 };
    case "error":
      return { active: false, speed: 0 };
    default:
      return { active: false, speed: 0 };
  }
}
