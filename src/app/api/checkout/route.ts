import { NextResponse } from "next/server";
import { createCheckout, sanitizeLines } from "@/lib/checkout";
import { originFromHeaders } from "@/lib/integrations";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { items?: unknown };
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
