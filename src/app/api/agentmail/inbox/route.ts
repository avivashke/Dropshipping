import { NextResponse } from "next/server";
import { ensureReplyWebhook, ensureSupportInbox } from "@/lib/agentmail";
import { hasAgentMail, hasAgentMailWebhook, siteUrl } from "@/lib/integrations";
import { verifyAdminBearer } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Owner-only setup: POST ensures inbox and webhook registration using Bearer auth
 * (never GET state mutation or URL query secrets, and never returns secrets in JSON).
 */
export async function POST(request: Request) {
  if (!verifyAdminBearer(request)) {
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
      webhookSecretConfigured: secretSet,
    });
  } catch {
    return NextResponse.json({ error: "AgentMail did not answer." }, { status: 502 });
  }
}
