import { NextResponse } from "next/server";
import { addSubscriber } from "@/lib/email";
import { downloadUrlFor } from "@/lib/token";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  try {
    const { email } = (await request.json()) as { email?: string };
    if (!email || !EMAIL.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const signed = await addSubscriber(email.trim().toLowerCase());
    const download = await downloadUrlFor(["reset-checklist"], `lead_${Date.now().toString(36)}`);

    return NextResponse.json({ ok: true, stored: signed, download });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
