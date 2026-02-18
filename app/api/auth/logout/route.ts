import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // Utiliser le host réel (important derrière Nginx/VPS)
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const loginUrl = `${proto}://${host}/login`;

  const res = NextResponse.redirect(loginUrl);
  res.cookies.set("session", "", { maxAge: 0, path: "/" });
  return res;
}
