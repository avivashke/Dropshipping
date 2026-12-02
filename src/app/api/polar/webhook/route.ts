import { NextResponse } from "next/server";
import { verifyPolarSignature, downloadUrlFor } from "@/lib/token";
import { sendDeliveryEmail } from "@/lib/email";
import { getProduct } from "@/lib/catalog";

export const runtime = "nodejs";

type PolarOrder = {
  id?: string;
  total_amount?: number;
  customer?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
};

export async function POST(request: Request) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  }

  const payload = await request.text();
  const valid = await verifyPolarSignature(payload, request.headers, secret);
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 403 });
  }

  let event: { type?: string; data?: PolarOrder };
  try {
    event = JSON.parse(payload) as { type?: string; data?: PolarOrder };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  // Anything else is acknowledged so Polar stops retrying it.
  if (event.type !== "order.paid") {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const order = event.data;
  const email = order?.customer?.email;
  if (!order || !email) {
    return NextResponse.json({ received: true, note: "No email on order." });
  }

  const lines = (() => {
    try {
      return JSON.parse(order.metadata?.items || "[]") as { slug: string; qty: number }[];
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

  const orderId = order.metadata?.order || order.id || "polar";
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
    total: order.total_amount ?? products.reduce((sum, product) => sum + product.price, 0),
    links,
  });

  return NextResponse.json({ received: true, emailed: sent });
}
