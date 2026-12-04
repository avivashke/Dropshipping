import { NextResponse } from "next/server";
import { addSubscriber } from "@/lib/email";
import { enforceRateLimit, isSameOriginRequest } from "@/lib/security";
import { downloadUrlFor } from "@/lib/token";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceRateLimit(request, "subscribe", 15, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }
  try {
    const { email, marketingConsent } = (await request.json()) as {
      email?: string;
      marketingConsent?: boolean;
    };
    if (!email || !EMAIL.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const signed = marketingConsent
      ? await addSubscriber(email.trim().toLowerCase())
      : false;
    const download = await downloadUrlFor(["reset-checklist"], `lead_${Date.now().toString(36)}`);

    return NextResponse.json({ ok: true, stored: signed, download });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
