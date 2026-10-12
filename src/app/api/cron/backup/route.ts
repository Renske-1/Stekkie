import { NextRequest, NextResponse } from "next/server";
import { createBackup } from "@/lib/backup";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await createBackup();
    return NextResponse.json({ status: "ok", ...result });
  } catch (err) {
    return NextResponse.json({ status: "error", error: err instanceof Error ? err.message : "onbekend" }, { status: 500 });
  }
}
