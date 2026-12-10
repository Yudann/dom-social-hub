import { getOrderById } from "@/lib/order-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(request: Request) {
  const ids = Array.from(
    new Set((new URL(request.url).searchParams.get("ids") || "").split(",")),
  )
    .filter((id) => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    .slice(0, 50);
  if (!ids.length) return new Response("Pesanan tidak valid.", { status: 400 });
  const checks = await Promise.allSettled(ids.map((id) => getOrderById(id)));
  const allowed = new Set(
    checks.flatMap((check) =>
      check.status === "fulfilled" ? [check.value.id] : [],
    ),
  );
  if (!allowed.size)
    return new Response("Pesanan tidak ditemukan.", { status: 404 });
  const admin = getSupabaseAdmin();
  const encoder = new TextEncoder();
  let dispose = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (text: string) => {
        if (!closed) controller.enqueue(encoder.encode(text));
      };
      const channel = admin
        .channel("guest-stream-" + crypto.randomUUID())
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "orders" },
          (payload) => {
            const row = payload.new;
            if (allowed.has(row.id))
              send(
                "data: " +
                  JSON.stringify({
                    id: row.id,
                    status: row.status,
                    payment_status: row.payment_status,
                  }) +
                  "\n\n",
              );
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") send("event: connected\ndata: {}\n\n");
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
            send("event: unavailable\ndata: {}\n\n");
        });
      const heartbeat = setInterval(() => send(": keepalive\n\n"), 15000);
      const timeout = setTimeout(() => dispose(), 55000);
      dispose = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(timeout);
        request.signal.removeEventListener("abort", dispose);
        void admin.removeChannel(channel);
        try {
          controller.close();
        } catch {
          /* Stream already cancelled by the client. */
        }
      };
      request.signal.addEventListener("abort", dispose, { once: true });
      if (request.signal.aborted) dispose();
    },
    cancel() {
      dispose();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-cache, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
