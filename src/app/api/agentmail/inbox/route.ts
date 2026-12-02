import { NextResponse } from "next/server";
import { ensureReplyWebhook, ensureSupportInbox } from "@/lib/agentmail";
import { hasAgentMail, hasAgentMailWebhook, siteUrl } from "@/lib/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Same rule as /launch: token in production, open in local development. */
function allowed(request: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (token) return new URL(request.url).searchParams.get("key") === token;
  return process.env.NODE_ENV !== "production";
}

/**
 * Owner-only setup: resolves the store's support inbox (the one named in
 * AGENTMAIL_INBOX, or a newly created one), registers the reply webhook and
 * returns the address plus the webhook secret to put in the environment.
 */
export async function GET(request: Request) {
  if (!allowed(request)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (!hasAgentMail()) {
    return NextResponse.json({ error: "Set AGENTMAIL_API_KEY first." }, { status: 503 });
  }

  try {
    const [inbox, webhook] = await Promise.all([ensureSupportInbox(), ensureReplyWebhook()]);
    if (!inbox) {
      return NextResponse.json({ error: "Set AGENTMAIL_API_KEY first." }, { status: 503 });
    }

    const secretSet = hasAgentMailWebhook();
    return NextResponse.json({
      inboxId: inbox.inboxId,
      email: inbox.email,
      webhookUrl: webhook?.url ?? `${siteUrl()}/api/agentmail/webhook`,
      events: ["message.received"],
      webhookEnabled: webhook?.enabled ?? false,
      webhookCreated: webhook?.created ?? false,
      // Returned only while it is not configured yet; afterwards it lives in the Worker.
      webhookSecret: secretSet ? undefined : webhook?.secret,
      next: secretSet
        ? ["AGENTMAIL_WEBHOOK_SECRET is set — send a test email to the inbox."]
        : [
            "Copy webhookSecret into AGENTMAIL_WEBHOOK_SECRET in .env.local.",
            "Run: bun run ops secrets (pushes it to the live Worker, no deploy needed).",
            "Send a test email to the inbox and check the automatic reply.",
          ],
    });
  } catch (error) {
    console.error("agentmail_inbox_failed", error);
    return NextResponse.json({ error: (error as Error).message || "AgentMail did not answer." }, { status: 502 });
  }
}
