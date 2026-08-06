import { Provider, Role } from "./types";

/**
 * Provider backend abstraction.
 *
 * Each backend turns a system prompt + message history into a completion.
 * Network backends call the real vendor APIs when an `apiKey` is present;
 * otherwise they transparently fall back to the local simulator so the app
 * is always demonstrable without credentials.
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
  /** True when we couldn't reach the real API and used the simulator. */
  fellBack?: boolean;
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
  const rates =
    PRICING_BY_TYPE[provider.type] ?? { input: 0, output: 0 };
  return (
    (input / 1_000_000) * rates.input + (output / 1_000_000) * rates.output
  );
}

import { PRICING } from "./types";
const PRICING_BY_TYPE = PRICING;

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
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((p: { text?: string }) => p?.text ?? "")
    .join("")
    .trim();
  return {
    content: text || "(empty response)",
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
/*  Simulated backend — deterministic, no network, always works               */
/* -------------------------------------------------------------------------- */

/**
 * Produces a believable, task-aware collaborative reply. It inspects the
 * conversation for the user's task and what other agents already said, then
 * writes an in-character response. Used both as a real "provider" and as the
 * automatic fallback when no API key is configured.
 */
async function callSimulated(input: GenerateInput): Promise<GenerateResult> {
  const { provider, messages } = input;
  await jitter(420, 900);

  const task = extractTask(messages);
  const prior = messages.filter((m) => m.role === "assistant");
  const isFirst = prior.length === 0;
  const others = prior.slice(-2);

  const persona = PERSONAS[provider.id] ?? defaultPersona(provider);

  const reasoning = buildReasoning(persona, task, others, isFirst);
  const content = buildContent(persona, task, others, isFirst, provider);

  return {
    content,
    reasoning,
    inputTokens: estimateTokens(input.system + JSON.stringify(messages)),
    outputTokens: estimateTokens(content + reasoning),
  };
}

interface Persona {
  stance: string;
  openers: string[];
  verbs: string[];
  worries: string[];
}

const PERSONAS: Record<string, Persona> = {
  "sim-aurora": {
    stance: "creative synthesist",
    openers: [
      "Here's a direction I'd explore first:",
      "Let me pitch an angle the others may not land on —",
      "Big-picture take:",
    ],
    verbs: ["lean into", "sketch", "reframe", "reimagine"],
    worries: [
      "We shouldn't optimise prematurely",
      "The UX matters as much as correctness",
      "Boring tech can win here",
    ],
  },
  "sim-meridian": {
    stance: "systems architect",
    openers: [
      "Structurally, I'd model it like this:",
      "Before we write code, the contract matters —",
      "Let me put the pieces on the table:",
    ],
    verbs: ["decompose", "interface", "pipeline", "encapsulate"],
    worries: [
      "Where does this break at 10× load?",
      "We need an explicit error path",
      "State ownership is unclear",
    ],
  },
  "sim-vanguard": {
    stance: "senior critic",
    openers: [
      "Pushing back a little:",
      "What I'd want to see before trusting this:",
      "Stress-testing the proposal:",
    ],
    verbs: ["interrogate", "audit", "stress-test", "validate"],
    worries: [
      "Concurrency: two writers, same record",
      "No retry on transient failure",
      "This silently drops empty input",
    ],
  },
};

function defaultPersona(p: Provider): Persona {
  return {
    stance: p.tagline || "collaborator",
    openers: ["Here's my read:", "My contribution:", "Building on that:"],
    verbs: ["propose", "review", "implement"],
    worries: ["Edge cases", "Correctness", "Clarity"],
  };
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function buildReasoning(
  persona: Persona,
  task: string,
  others: ChatTurn[],
  isFirst: boolean,
): string {
  const steps = [
    isFirst
      ? `Parsed the task: "${truncate(task, 120)}".`
      : `Read ${others.length} prior message${others.length === 1 ? "" : "s"} from the other agents.`,
    `Adopted my stance as ${persona.stance}.`,
    `Decided to ${pick(persona.verbs, task.length)} the strongest available idea.`,
    `Flagged a watch-item: ${pick(persona.worries, others.length + 1)}.`,
  ];
  return steps.join(" ");
}

function buildContent(
  persona: Persona,
  task: string,
  others: ChatTurn[],
  isFirst: boolean,
  provider: Provider,
): string {
  const opener = pick(persona.openers, task.length + others.length);
  const topic = truncate(task, 80) || "the problem";
  const agree = others.length
    ? `I'm largely with ${others[others.length - 1].content.slice(0, 0) || "the group"} on direction, `
    : "";

  const body = isFirst
    ? `For ${topic}, I'd ${pick(persona.verbs, task.length)} it around a single source of truth and keep the happy path obvious. The interesting decision is where to put the boundary between what we compute and what we hand to the caller.`
    : `${agree}but I'd ${pick(persona.verbs, others.length + 3)} the edge cases before we commit — specifically ${pick(persona.worries, others.length + 2).toLowerCase()}. If we address that, this ships cleanly.`;

  return `${opener} ${body}`;
}

function truncate(s: string, n: number): string {
  s = (s || "").trim();
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function extractTask(messages: ChatTurn[]): string {
  const userMsgs = messages.filter((m) => m.role === "user");
  return userMsgs[userMsgs.length - 1]?.content ?? "";
}

function jitter(min: number, max: number): Promise<void> {
  const ms = min + Math.floor(Math.random() * (max - min));
  return new Promise((r) => setTimeout(r, ms));
}

/* -------------------------------------------------------------------------- */
/*  Dispatch                                                                  */
/* -------------------------------------------------------------------------- */

export async function generate(
  input: GenerateInput,
): Promise<{ result: GenerateResult; usage: UsageDelta }> {
  const { provider } = input;
  const backend = provider.type;
  const hasKey = Boolean(provider.apiKey);

  // Combine the caller's abort signal with a hard timeout so a black-holed
  // provider endpoint can never hang the whole conversation.
  const timeout = AbortSignal.timeout(15000);
  const signal = input.signal
    ? (AbortSignal.any([input.signal, timeout]) as AbortSignal)
    : timeout;
  const guarded: GenerateInput = { ...input, signal };

  try {
    let result: GenerateResult;
    if (backend === "simulated" || !hasKey) {
      result = await callSimulated(guarded);
      if (backend !== "simulated") result.fellBack = true;
    } else if (backend === "claude") {
      result = await callClaude(guarded);
    } else if (backend === "openai" || backend === "openai-compatible") {
      result = await callOpenAI(guarded);
    } else if (backend === "gemini") {
      result = await callGemini(guarded);
    } else {
      result = await callSimulated(guarded);
    }
    const usage: UsageDelta = {
      requests: 1,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costUsd: cost(provider, result.inputTokens, result.outputTokens),
      errors: 0,
    };
    return { result, usage };
  } catch (err) {
    // Fail soft: never break the conversation because one provider errored.
    const result = await callSimulated(input);
    result.fellBack = true;
    const reason = (err as Error)?.name?.includes("Timeout")
      ? "timed out"
      : (err as Error).message;
    result.content = `${result.content}\n\n> ⚠️ ${provider.name} backend unavailable (${reason}); replied via simulator.`;
    return {
      result,
      usage: {
        requests: 1,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        costUsd: 0,
        errors: 1,
      },
    };
  }
}
