import { NextResponse } from "next/server";
import { createCheckout, sanitizeLines } from "@/lib/checkout";
import { originFromHeaders } from "@/lib/integrations";
import { enforceRateLimit, isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  if (!enforceRateLimit(request, "checkout", 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }
  try {
    const body = (await request.json()) as { items?: unknown; digitalWaiverAccepted?: boolean };
    if (body?.digitalWaiverAccepted === false) {
      return NextResponse.json(
        { error: "Please acknowledge immediate digital delivery before checkout." },
        { status: 400 },
      );
    }
    const lines = sanitizeLines(body?.items);
    if (!lines.length) {
      return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    }

    const result = await createCheckout(lines, originFromHeaders(request.headers));
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("checkout_route_failed", error);
    return NextResponse.json(
      { error: "Checkout could not be started. Please try again in a moment." },
      { status: 500 },
    );
  }
}
