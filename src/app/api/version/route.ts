import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Welke versie van Stekkie draait er nu? Een geopende pagina vergelijkt dit met haar eigen versie. */
export function GET() {
  return NextResponse.json({ id: process.env.VERCEL_DEPLOYMENT_ID ?? "dev" }, { headers: { "Cache-Control": "no-store" } });
}
