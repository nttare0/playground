import { Provider, Role, PRICING } from "./types";

/**
 * Provider backend abstraction — real mode.
 *
 * Each backend turns a system prompt + message history into a completion by
 * calling the real vendor API. There is no simulator fallback: a missing key or
 * a network error propagates as an error so the orchestrator can surface it.
 */

export interface ChatTurn {
  role: Role;
  content: string;
}

export interface GenerateInput {
  provider: Provider;
  system: string;
  messages: ChatTurn[];
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface GenerateResult {
  content: string;
  reasoning?: string;
  inputTokens: number;
  outputTokens: number;
}

export interface UsageDelta {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  errors: number;
}

export const estimateTokens = (text: string): number =>
  Math.max(1, Math.round(text.length / 4));

function cost(provider: Provider, input: number, output: number): number {
  const rates = PRICING[provider.type] ?? { input: 0, output: 0 };
  return (
    (input / 1_000_000) * rates.input + (output / 1_000_000) * rates.output
  );
}

/* -------------------------------------------------------------------------- */
/*  Claude (Anthropic Messages API)                                           */
/* -------------------------------------------------------------------------- */

async function callClaude(input: GenerateInput): Promise<GenerateResult> {
  const { provider, system, messages, maxTokens = 1024, signal } = input;
  const base = provider.baseUrl?.replace(/\/$/, "") || "https://api.anthropic.com";
  const res = await fetch(`${base}/v1/messages`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": provider.apiKey ?? "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: maxTokens,
      system,
      messages: messages.map((m) => ({
        role: m.role === "system" ? "user" : m.role,
        content: m.content,
      })),
    }),
  });
  if (!res.ok) {
    throw new Error(`Claude API ${res.status}: ${await safeText(res)}`);
  }
  const data = await res.json();
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .map((b: { text?: string }) => b?.text ?? "")
    .join("")
    .trim();
  return {
    content: text || "(empty response)",
    inputTokens: data?.usage?.input_tokens ?? estimateTokens(system + JSON.stringify(messages)),
    outputTokens: data?.usage?.output_tokens ?? estimateTokens(text),
  };
}

/* -------------------------------------------------------------------------- */
/*  OpenAI Chat Completions (also covers OpenAI-compatible endpoints)         */
/* -------------------------------------------------------------------------- */

async function callOpenAI(input: GenerateInput): Promise<GenerateResult> {
  const { provider, system, messages, maxTokens = 1024, signal } = input;
  const base = provider.baseUrl?.replace(/\/$/, "") || "https://api.openai.com";
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${provider.apiKey ?? ""}`,
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: maxTokens,
      temperature: provider.temperature,
      messages: [
        { role: "system", content: system },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API ${res.status}: ${await safeText(res)}`);
  }
  const data = await res.json();
  const text: string = data?.choices?.[0]?.message?.content ?? "";
  return {
    content: text.trim() || "(empty response)",
    inputTokens: data?.usage?.prompt_tokens ?? estimateTokens(system + JSON.stringify(messages)),
    outputTokens: data?.usage?.completion_tokens ?? estimateTokens(text),
  };
}

/* -------------------------------------------------------------------------- */
/*  Google Gemini (generateContent)                                           */
/* -------------------------------------------------------------------------- */

async function callGemini(input: GenerateInput): Promise<GenerateResult> {
  const { provider, system, messages, maxTokens = 1024, signal } = input;
  const base =
    provider.baseUrl?.replace(/\/$/, "") ||
    "https://generativelanguage.googleapis.com";
  const url = `${base}/v1beta/models/${provider.model}:generateContent?key=${provider.apiKey ?? ""}`;
  const res = await fetch(url, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature: provider.temperature,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini API ${res.status}: ${await safeText(res)}`);
  }
  const data = await res.json();
  // Gemini can return a candidate with no content when content is blocked.
  const finishReason = data?.candidates?.[0]?.finishReason;
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((p: { text?: string }) => p?.text ?? "")
    .join("")
    .trim();
  return {
    content:
      text ||
      `(empty response${finishReason ? ` — ${finishReason}` : ""})`,
    inputTokens:
      data?.usageMetadata?.promptTokenCount ?? estimateTokens(system + JSON.stringify(messages)),
    outputTokens: data?.usageMetadata?.candidatesTokenCount ?? estimateTokens(text),
  };
}

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 200);
  } catch {
    return res.statusText;
  }
}

/* -------------------------------------------------------------------------- */
/*  Dispatch                                                                  */
/* -------------------------------------------------------------------------- */

export async function generate(
  input: GenerateInput,
): Promise<{ result: GenerateResult; usage: UsageDelta }> {
  const { provider } = input;

  if (!provider.apiKey) {
    throw new Error(`No API key configured for ${provider.name}.`);
  }

  // Hard timeout so a black-holed endpoint can never hang the conversation.
  const timeout = AbortSignal.timeout(30000);
  const signal = input.signal
    ? (AbortSignal.any([input.signal, timeout]) as AbortSignal)
    : timeout;
  const guarded: GenerateInput = { ...input, signal };

  let result: GenerateResult;
  switch (provider.type) {
    case "claude":
      result = await callClaude(guarded);
      break;
    case "openai":
    case "openai-compatible":
      result = await callOpenAI(guarded);
      break;
    case "gemini":
      result = await callGemini(guarded);
      break;
    default:
      throw new Error(
        `Unsupported provider type "${provider.type}" for ${provider.name}.`,
      );
  }

  return {
    result,
    usage: {
      requests: 1,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costUsd: cost(provider, result.inputTokens, result.outputTokens),
      errors: 0,
    },
  };
}
