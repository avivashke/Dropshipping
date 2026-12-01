import { NextResponse } from "next/server";
import { ensureSupportInbox } from "@/lib/agentmail";
import { hasAgentMail, siteUrl } from "@/lib/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Same rule as /launch: token in production, open in local development. */
function allowed(request: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (token) return new URL(request.url).searchParams.get("key") === token;
  return process.env.NODE_ENV !== "production";
}

/**
 * Owner-only setup: creates the store's support inbox on the first call and
 * returns the address plus the webhook URL to register in the AgentMail console.
 */
export async function GET(request: Request) {
  if (!allowed(request)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (!hasAgentMail()) {
    return NextResponse.json({ error: "Set AGENTMAIL_API_KEY first." }, { status: 503 });
  }

  try {
    const inbox = await ensureSupportInbox();
    if (!inbox) {
      return NextResponse.json({ error: "Set AGENTMAIL_API_KEY first." }, { status: 503 });
    }
    return NextResponse.json({
      inboxId: inbox.inboxId,
      email: inbox.email,
      webhookUrl: `${siteUrl()}/api/agentmail/webhook`,
      events: ["message.received"],
    });
  } catch (error) {
    console.error("agentmail_inbox_failed", error);
    return NextResponse.json({ error: "AgentMail did not answer." }, { status: 502 });
  }
}
