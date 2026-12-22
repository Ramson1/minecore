import { NextResponse } from "next/server";

/**
 * Referral short link: /r/MC-GOLD-4821 -> /register?ref=MC-GOLD-4821
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const clean = decodeURIComponent(code ?? "").trim().toUpperCase();
  const url = new URL(clean ? `/register?ref=${encodeURIComponent(clean)}` : "/register", _request.url);
  return NextResponse.redirect(url);
}
