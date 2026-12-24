import { connection } from "next/server";
import { subscribeCrowdUpdates } from "@/lib/eventBus";
import { getCrowdStatus } from "@/modules/crowd-ai/service";

export async function GET(request: Request) {
  await connection();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const sendPing = () => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          closed = true;
        }
      };

      // Send initial live crowd snapshot immediately
      try {
        const initial = await getCrowdStatus(false);
        sendEvent("crowd", initial);
      } catch {
        // ignore initial fetch failure
      }

      const unsubscribe = subscribeCrowdUpdates((crowd) => {
        sendEvent("crowd", crowd);
      });

      // 15s SSE keep-alive ping + watchdog re-evaluation
      const pingInterval = setInterval(async () => {
        sendPing();
        try {
          const latest = await getCrowdStatus(false);
          sendEvent("crowd", latest);
        } catch {
          // ignore
        }
      }, 15_000);

      request.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(pingInterval);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
