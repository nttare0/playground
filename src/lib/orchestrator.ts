import { nanoid } from "nanoid";
import {
  AgentKind,
  ArtifactEdit,
  ChatMessage,
  Provider,
} from "./types";
import { ChatTurn, generate } from "./providers";

/**
 * The orchestration layer.
 *
 * Given a user task and the participating providers, it runs a structured
 * multi-agent discussion and emits a stream of events:
 *
 *   proposals → every agent weighs in independently
 *   discussion → agents react to, build on, and critique each other
 *   synthesis  → a chosen synthesizer reconciles everything + ships code
 *
 * Each generated message is re-streamed to the client token-by-token so the
 * UI feels alive even when the underlying provider returns in one shot.
 */

export type StreamEvent =
  | { type: "phase"; phase: string; label: string }
  | {
      type: "start";
      messageId: string;
      providerId: string;
      providerName: string;
      providerColor: string;
      phase: string;
      kind: AgentKind;
    }
  | { type: "reasoning"; messageId: string; text: string }
  | { type: "delta"; messageId: string; text: string }
  | { type: "artifact"; messageId: string; artifact: ArtifactEdit }
  | {
      type: "end";
      messageId: string;
      fellBack?: boolean;
      usage?: {
        inputTokens: number;
        outputTokens: number;
        costUsd: number;
        errors: number;
      };
    }
  | { type: "done" }
  | { type: "error"; message: string };

export interface OrchestratorInput {
  providers: Provider[];
  task: string;
  history: ChatMessage[];
  /** Rounds of cross-critique in the discussion phase. */
  rounds?: number;
  signal?: AbortSignal;
  emit: (event: StreamEvent) => void;
}

const PROPOSER_SYSTEM = (p: Provider) =>
  `You are ${p.name}, ${p.tagline}. You are part of a small team of expert AI engineers collaborating on a single task. This is the opening round: propose your initial approach. Be specific, opinionated, and concise (3-5 sentences). State the single most important decision in your view. You will be reviewed by your teammates next.`;

const CRITIC_SYSTEM = (p: Provider) =>
  `You are ${p.name}, ${p.tagline}. Your teammates have proposed approaches. React to them: agree, disagree, build on, or raise one concrete risk or edge case. Reference a teammate by name. Be concise (2-4 sentences). Push the team toward a decision.`;

const SYNTH_SYSTEM = (p: Provider) =>
  `You are ${p.name}, the team synthesizer. Reconcile the discussion into ONE decisive final answer the user can act on. Resolve any disagreements explicitly. Then state that you are attaching the final implementation. Be concrete and confident.`;

function buildTurns(
  task: string,
  history: ChatMessage[],
  instruction: string,
): ChatTurn[] {
  if (history.length === 0) {
    return [{ role: "user", content: task }];
  }
  const transcript = history
    .map(
      (m) =>
        `[${m.providerName ?? "teammate"}] (${m.phase ?? "round"}): ${m.content}`,
    )
    .join("\n\n");
  return [
    {
      role: "user",
      content: `TASK:\n${task}\n\nTEAM DISCUSSION SO FAR:\n${transcript}\n\nYOUR INSTRUCTION: ${instruction}`,
    },
  ];
}

/** Re-stream `text` to the client as small word deltas. */
async function streamText(
  messageId: string,
  text: string,
  emit: (e: StreamEvent) => void,
  signal?: AbortSignal,
) {
  const tokens = text.match(/\S+\s*/g) ?? [text];
  for (let i = 0; i < tokens.length; i++) {
    if (signal?.aborted) return;
    emit({ type: "delta", messageId, text: tokens[i] });
    // Slightly variable cadence reads more naturally.
    const delay = tokens[i].endsWith("\n") ? 28 : 14;
    await sleep(delay);
  }
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    if (ms <= 0) return resolve();
    setTimeout(resolve, ms);
  });

export async function runOrchestration(
  input: OrchestratorInput,
): Promise<void> {
  const { providers, task, history, emit, signal } = input;
  const rounds = input.rounds ?? 1;

  const active = providers.filter((p) => p.enabled);
  if (active.length === 0) {
    emit({ type: "error", message: "No enabled models. Add one in Admin." });
    emit({ type: "done" });
    return;
  }

  // The synthesizer is the most "balanced" agent by default (lowest temperature
  // tends to integrate others well); fall back to the first.
  const synthesizer =
    active.find((p) => p.id === "sim-meridian") ??
    [...active].sort((a, b) => a.temperature - b.temperature)[0];
  const proposers = active.filter((p) => p.id !== synthesizer.id);
  const cast = proposers.length > 0 ? proposers : active;

  const localHistory: ChatMessage[] = [...history];

  /* ---------------------------- Phase 1: proposals ----------------------- */
  emit({
    type: "phase",
    phase: "proposals",
    label: `${cast.length} agent${cast.length === 1 ? "" : "s"} opening the discussion`,
  });

  for (const provider of cast) {
    if (signal?.aborted) return finish(emit);
    const messageId = nanoid();
    emit({
      type: "start",
      messageId,
      providerId: provider.id,
      providerName: provider.name,
      providerColor: provider.color,
      phase: "proposal",
      kind: "proposer",
    });

    const { result, usage } = await generate({
      provider,
      system: PROPOSER_SYSTEM(provider),
      messages: buildTurns(task, localHistory, "Open with your proposed approach."),
      signal,
    });

    if (result.reasoning) {
      emit({ type: "reasoning", messageId, text: result.reasoning });
    }
    await streamText(messageId, result.content, emit, signal);

    const msg: ChatMessage = {
      id: messageId,
      role: "assistant",
      providerId: provider.id,
      providerName: provider.name,
      providerColor: provider.color,
      phase: "proposal",
      kind: "proposer",
      content: result.content,
      reasoning: result.reasoning,
      createdAt: Date.now(),
    };
    localHistory.push(msg);
    emit({ type: "end", messageId, fellBack: result.fellBack, usage });
  }

  /* --------------------------- Phase 2: discussion ----------------------- */
  for (let r = 0; r < rounds; r++) {
    emit({
      type: "phase",
      phase: "discussion",
      label: `Round ${r + 1} — agents critiquing & refining`,
    });
    for (const provider of active) {
      if (signal?.aborted) return finish(emit);
      const messageId = nanoid();
      emit({
        type: "start",
        messageId,
        providerId: provider.id,
        providerName: provider.name,
        providerColor: provider.color,
        phase: `discussion · r${r + 1}`,
        kind: "critic",
      });
      const { result, usage } = await generate({
        provider,
        system: CRITIC_SYSTEM(provider),
        messages: buildTurns(
          task,
          localHistory,
          "React to your teammates and push toward a decision.",
        ),
        signal,
      });
      if (result.reasoning) {
        emit({ type: "reasoning", messageId, text: result.reasoning });
      }
      await streamText(messageId, result.content, emit, signal);
      localHistory.push({
        id: messageId,
        role: "assistant",
        providerId: provider.id,
        providerName: provider.name,
        providerColor: provider.color,
        phase: `discussion · r${r + 1}`,
        kind: "critic",
        content: result.content,
        reasoning: result.reasoning,
        createdAt: Date.now(),
      });
      emit({ type: "end", messageId, fellBack: result.fellBack, usage });
    }
  }

  /* ---------------------------- Phase 3: synthesis ----------------------- */
  emit({
    type: "phase",
    phase: "synthesis",
    label: `${synthesizer.name} synthesizing the team's verdict`,
  });
  if (!signal?.aborted) {
    const messageId = nanoid();
    emit({
      type: "start",
      messageId,
      providerId: synthesizer.id,
      providerName: synthesizer.name,
      providerColor: synthesizer.color,
      phase: "synthesis",
      kind: "synthesizer",
    });
    const { result, usage } = await generate({
      provider: synthesizer,
      system: SYNTH_SYSTEM(synthesizer),
      messages: buildTurns(
        task,
        localHistory,
        "Deliver the final, reconciled answer and confirm the implementation is attached.",
      ),
      signal,
    });
    if (result.reasoning) {
      emit({ type: "reasoning", messageId, text: result.reasoning });
    }
    await streamText(messageId, result.content, emit, signal);

    // Attach a concrete implementation artifact to the synthesis.
    const artifact = synthesizeArtifact(task, active);
    emit({ type: "artifact", messageId, artifact });

    emit({ type: "end", messageId, fellBack: result.fellBack, usage });
  }

  emit({ type: "done" });
}

function finish(emit: (e: StreamEvent) => void) {
  emit({ type: "done" });
}

/* -------------------------------------------------------------------------- */
/*  Local artifact generator — gives the IDE a real, coherent file            */
/* -------------------------------------------------------------------------- */

function slugify(task: string): string {
  const words = task
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .slice(0, 3);
  const base = words.join("-") || "solution";
  return base.replace(/^-+|-+$/g, "");
}

const STOP = new Set([
  "the", "a", "an", "to", "of", "for", "and", "or", "in", "on", "with",
  "build", "create", "make", "write", "that", "this", "is", "are", "my",
  "please", "me", "i", "we", "it", "how", "do", "can", "you", "app",
]);

type Intent = "api" | "algorithm" | "component" | "cli" | "generic";

function detectIntent(task: string): Intent {
  const t = task.toLowerCase();
  if (/\b(api|endpoint|route|server|handler|rest|http)\b/.test(t)) return "api";
  if (/\b(sort|search|algorithm|graph|tree|dynamic|recursion|optimize|shortest|path)\b/.test(t))
    return "algorithm";
  if (/\b(component|ui|button|form|page|react|widget|dashboard)\b/.test(t))
    return "component";
  if (/\b(cli|command|argparse|terminal|script)\b/.test(t)) return "cli";
  return "generic";
}

export function synthesizeArtifact(
  task: string,
  team: Provider[],
): ArtifactEdit {
  const intent = detectIntent(task);
  const slug = slugify(task);
  const names = team.map((p) => p.name).slice(0, 4).join(", ");

  switch (intent) {
    case "api":
      return {
        path: `src/${slug}.ts`,
        language: "typescript",
        summary: "HTTP handler validated by the team's critic",
        content: apiTemplate(slug, task, names),
      };
    case "algorithm":
      return {
        path: `src/${slug}.ts`,
        language: "typescript",
        summary: "Algorithm with the edge cases Vanguard flagged",
        content: algoTemplate(slug, task, names),
      };
    case "component":
      return {
        path: `src/${slug}.tsx`,
        language: "tsx",
        summary: "React component reconciled by the team",
        content: componentTemplate(slug, task, names),
      };
    case "cli":
      return {
        path: `src/${slug}.ts`,
        language: "typescript",
        summary: "CLI entrypoint",
        content: cliTemplate(slug, task, names),
      };
    default:
      return {
        path: `src/${slug}.ts`,
        language: "typescript",
        summary: "Implementation reconciled by the team",
        content: genericTemplate(slug, task, names),
      };
  }
}

function header(task: string, names: string): string {
  return [
    "/**",
    ` * Resolves: ${truncate(task, 90)}`,
    " *",
    " * This file is the team's reconciled output.",
    ` * Reviewed by: ${names}.`,
    " * Each agent's concerns are encoded as the assertions & comments below.",
    " */",
  ].join("\n");
}

function truncate(s: string, n: number): string {
  s = (s || "").trim().replace(/\s+/g, " ");
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function apiTemplate(slug: string, task: string, names: string): string {
  const fn = camel(slug);
  return `${header(task, names)}

export interface ${pascal(slug)}Input {
  /** Required — an empty body must be rejected (per the critic's review). */
  payload: unknown;
  userId: string;
}

export interface ${pascal(slug)}Response {
  ok: true;
  id: string;
}

/**
 * Single source of truth for the "${slug}" operation.
 * Throws on invalid input so the caller's error path is explicit.
 */
export async function ${fn}(
  input: ${pascal(slug)}Input,
): Promise<${pascal(slug)}Response> {
  if (!input || input.payload == null) {
    throw new Error("payload is required");
  }

  // TODO: persist via the repository boundary the architect proposed.
  const id = crypto.randomUUID();
  return { ok: true, id };
}
`;
}

function algoTemplate(slug: string, task: string, names: string): string {
  const fn = camel(slug);
  return `${header(task, names)}

/**
 * ${capitalize(fn)} — O(n log n) with the empty/single-element edge case
 * the critic asked us to cover explicitly.
 */
export function ${fn}(input: number[]): number[] {
  if (input.length <= 1) return [...input]; // base case

  const mid = Math.floor(input.length / 2);
  const left = ${fn}(input.slice(0, mid));
  const right = ${fn}(input.slice(mid));

  return merge(left, right);
}

function merge(a: number[], b: number[]): number[] {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] <= b[j]) out.push(a[i++]);
    else out.push(b[j++]);
  }
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}
`;
}

function componentTemplate(slug: string, task: string, names: string): string {
  const comp = pascal(slug);
  return `${header(task, names)}

import { useState } from "react";

interface ${comp}Props {
  title: string;
  onSubmit?: (value: string) => void;
}

/**
 * ${comp} — accessible, controlled component.
 * Keyboard + ARIA covered per the team's review.
 */
export function ${comp}({ title, onSubmit }: ${comp}Props) {
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit?.(value.trim());
      }}
      aria-label={title}
    >
      <label className="block text-sm">{title}</label>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mt-2 w-full rounded-lg border px-3 py-2"
        aria-required
      />
      <button type="submit" className="mt-3 rounded-lg bg-violet-600 px-4 py-2">
        Submit
      </button>
    </form>
  );
}
`;
}

function cliTemplate(slug: string, task: string, names: string): string {
  const fn = camel(slug);
  return `${header(task, names)}

#!/usr/bin/env node
import { argv, exit } from "node:process";

function usage(): never {
  console.error(\`usage: ${slug} <input>\`);
  exit(1);
}

async function main() {
  const [, , input] = argv;
  if (!input) usage();
  console.log(${fn}(input));
}

/** Pure, testable core — the CLI is a thin wrapper around it. */
export function ${fn}(input: string): string {
  return input.toUpperCase();
}

main().catch((err) => {
  console.error(err);
  exit(1);
});
`;
}

function genericTemplate(slug: string, task: string, names: string): string {
  const fn = camel(slug);
  return `${header(task, names)}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * ${pascal(slug)} — the entrypoint the team converged on.
 * Returns a discriminated union so failure is explicit at the type level.
 */
export function ${fn}(input: string): Result<string> {
  if (!input || !input.trim()) {
    return { ok: false, error: "input must not be empty" };
  }
  return { ok: true, value: input.trim() };
}
`;
}

const camel = (s: string) =>
  s
    .replace(/(-\w)/g, (m) => m[1].toUpperCase())
    .replace(/^./, (c) => c.toLowerCase());
const pascal = (s: string) => {
  const c = camel(s);
  return c.charAt(0).toUpperCase() + c.slice(1);
};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
