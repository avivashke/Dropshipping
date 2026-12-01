import { NextResponse } from "next/server";
import { verifyAgentMailSignature } from "@/lib/token";
import { answerCustomer, shouldAnswer } from "@/lib/agentmail";

export const runtime = "nodejs";

type AgentMailEvent = {
  event_type?: string;
  event_id?: string;
  message?: {
    inbox_id?: string;
    message_id?: string;
    from_?: string | string[];
    subject?: string;
    text?: string;
    extracted_text?: string;
    labels?: string[];
  };
};

export async function POST(request: Request) {
  const secret = process.env.AGENTMAIL_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  }

  const payload = await request.text();
  const valid = await verifyAgentMailSignature(payload, request.headers, secret);
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: AgentMailEvent;
  try {
    event = JSON.parse(payload) as AgentMailEvent;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (event.event_type !== "message.received") {
    return NextResponse.json({ received: true, ignored: event.event_type ?? "unknown" });
  }

  const message = event.message;
  const from = Array.isArray(message?.from_) ? message.from_[0] : message?.from_;
  if (!message?.inbox_id || !message.message_id || !from) {
    return NextResponse.json({ received: true, note: "No inbox, message id or sender." });
  }

  const email = {
    inboxId: message.inbox_id,
    messageId: message.message_id,
    from,
    subject: message.subject,
    text: message.extracted_text || message.text || "",
    labels: message.labels,
  };

  if (!shouldAnswer(email)) {
    return NextResponse.json({ received: true, replied: false, note: "Automated or already answered." });
  }

  try {
    const replied = await answerCustomer(email);
    return NextResponse.json({ received: true, replied });
  } catch (error) {
    // A non-2xx makes AgentMail retry the delivery, so nothing is lost.
    console.error("agentmail_reply_failed", error);
    return NextResponse.json({ error: "Reply failed — the delivery will be retried." }, { status: 502 });
  }
}
