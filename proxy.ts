import { NextResponse } from "next/server";

/**
 * Next.js 16 Proxy.
 * MineCore uses its own database-backed session cookies (no Supabase Auth),
 * so no cookie refresh is needed here; the request passes straight through.
 */
export async function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff|woff2|ttf)$).*)",
  ],
};
