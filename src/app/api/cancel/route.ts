import { NextResponse } from "next/server";
import { enforceRateLimit, isSameOriginRequest } from "@/lib/security";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceRateLimit(request, "cancel", 10, 60_000)) {
    return NextResponse.json({ error: "Too many cancellation requests. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      orderReference?: string;
      eligibility?: string;
      notes?: string;
    };
    const fullName = (body.fullName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const orderReference = (body.orderReference || "").trim();

    if (fullName.length < 2 || !EMAIL.test(email) || orderReference.length < 3) {
      return NextResponse.json(
        { error: "Please enter a valid full name, email address, and order reference." },
        { status: 400 },
      );
    }

    const confirmationId = `qfc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    console.info("consumer_cancellation_request", {
      confirmationId,
      orderReference,
      eligibility: body.eligibility === "protected_4m" ? "protected_4m" : "standard_14d",
    });

    return NextResponse.json({
      ok: true,
      confirmationId,
      receivedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Could not submit cancellation request." }, { status: 500 });
  }
}
