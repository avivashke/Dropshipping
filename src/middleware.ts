import { NextResponse, type NextRequest } from "next/server";

const CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://us.i.posthog.com https://api.ionblink.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://www.facebook.com https:; font-src 'self' data: https:; connect-src 'self' https://www.google-analytics.com https://us.i.posthog.com https://api.ionblink.com; object-src 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com https://polar.sh; frame-ancestors 'none'; upgrade-insecure-requests";

export function middleware(request: NextRequest) {
  const res = NextResponse.next();
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Content-Security-Policy", CSP);
  if (request.nextUrl.pathname.startsWith("/api/")) {
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
