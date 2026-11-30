import { NextResponse } from "next/server";
import { verifyStripeSignature, downloadUrlFor } from "@/lib/token";
import { sendDeliveryEmail } from "@/lib/email";
import { getProduct } from "@/lib/catalog";

export const runtime = "nodejs";

type StripeSession = {
  id: string;
  amount_total: number | null;
  customer_details?: { email?: string | null } | null;
  customer_email?: string | null;
  metadata?: Record<string, string> | null;
};

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  }

  const payload = await request.text();
  const valid = await verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret);
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: StripeSession } };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const session = event.data?.object;
  const email = session?.customer_details?.email || session?.customer_email;
  if (!session || !email) {
    return NextResponse.json({ received: true, note: "No email on session." });
  }

  const lines = (() => {
    try {
      return JSON.parse(session.metadata?.items || "[]") as { slug: string; qty: number }[];
    } catch {
      return [];
    }
  })();

  const products = lines
    .map((line) => getProduct(line.slug))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));

  if (!products.length) {
    return NextResponse.json({ received: true, note: "No matching items." });
  }

  const orderId = session.metadata?.order || session.id;
  const links = await Promise.all(
    products.map(async (product) => ({
      name: product.name,
      url: await downloadUrlFor([product.slug], orderId),
    })),
  );

  const sent = await sendDeliveryEmail({
    to: email,
    orderId,
    items: products.map((product) => ({ name: product.name, price: product.price })),
    total: session.amount_total ?? products.reduce((sum, product) => sum + product.price, 0),
    links,
  });

  return NextResponse.json({ received: true, emailed: sent });
}
