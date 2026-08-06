import { NextRequest } from "next/server";
import { store } from "@/lib/store";
import { runOrchestration, StreamEvent } from "@/lib/orchestrator";
import { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/chat
 * Body: { task: string, history: Partial<ChatMessage>[] }
 * Response: a streaming `application/x-ndjson` of orchestration events.
 *
 * Each assistant turn's token usage is attributed back to its provider so the
 * admin dashboard reflects real consumption.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const task: string = (body.task ?? "").toString().trim();
  if (!task) {
    return new Response(JSON.stringify({ error: "task is required" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const providers = await store.getEnabledProviders();
  const history: ChatMessage[] = Array.isArray(body.history) ? body.history : [];

  const encoder = new TextEncoder();
  let closed = false;

  // messageId -> providerId, so we can attribute usage on each turn's `end`.
  const owner = new Map<string, string>();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (event: StreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        } catch {
          /* controller already closed */
        }
      };

      const emit = (event: StreamEvent) => {
        if (event.type === "start") {
          owner.set(event.messageId, event.providerId);
        } else if (event.type === "end" && event.usage) {
          const pid = owner.get(event.messageId);
          if (pid) {
            void store.recordUsage(pid, {
              requests: 1,
              inputTokens: event.usage.inputTokens,
              outputTokens: event.usage.outputTokens,
              costUsd: event.usage.costUsd,
              errors: event.usage.errors,
            });
          }
        }
        write(event);
      };

      try {
        await runOrchestration({
          providers,
          task,
          history,
          signal: req.signal,
          emit,
        });
      } catch (err) {
        write({ type: "error", message: (err as Error).message });
        write({ type: "done" });
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {
          /* noop */
        }
      }
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
      connection: "keep-alive",
    },
  });
}
