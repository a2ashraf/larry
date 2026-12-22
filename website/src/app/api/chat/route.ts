import { auth } from "@/lib/auth";
import { checkRateLimit, incrementUsage } from "@/lib/rate-limit";
import { notifyAdmin } from "@/lib/notifications";

export async function POST(request: Request) {
  // 1. Auth check
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = session.user.email;

  // 2. Rate limit check
  const rl = checkRateLimit(email);
  if (!rl.allowed) {
    return Response.json(
      { error: "Rate limit exceeded", remaining: 0, limit: rl.limit },
      { status: 429 },
    );
  }

  // 3. Parse body
  const body = await request.json();
  const { messages, honeypot } = body as {
    messages: Array<{ role: string; content: string }>;
    honeypot?: string;
  };

  // 4. Bot detection — honeypot
  if (honeypot) {
    // Silently reject
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Messages required" }, { status: 400 });
  }

  // 5. Increment usage
  incrementUsage(email);
  const remaining = rl.remaining - 1;

  // 6. Notify admin if limit hit
  if (remaining <= 0) {
    notifyAdmin(
      "[Larry Web] Rate limit reached",
      `User ${email} has hit their daily limit of ${rl.limit} queries.`,
    ).catch(() => {});
  }

  // 7. Forward to Larry gateway
  const gatewayUrl = process.env.LARRY_GATEWAY_URL || "http://178.156.203.79:18795";
  const gatewayToken = process.env.LARRY_GATEWAY_TOKEN;

  if (!gatewayToken) {
    return Response.json(
      { error: "Gateway not configured" },
      { status: 503 },
    );
  }

  const gatewayRes = await fetch(`${gatewayUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${gatewayToken}`,
    },
    body: JSON.stringify({
      model: "openclaw",
      messages,
      stream: true,
      user: email,
    }),
  });

  if (!gatewayRes.ok) {
    const errText = await gatewayRes.text().catch(() => "Unknown error");
    return Response.json(
      { error: "Gateway error", details: errText },
      { status: gatewayRes.status },
    );
  }

  // 8. Stream response back
  return new Response(gatewayRes.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-RateLimit-Remaining": String(remaining),
      "X-RateLimit-Limit": String(rl.limit),
    },
  });
}
