import { NextRequest, NextResponse } from "next/server";
import { createBackup } from "@/lib/backup";
import { isAuthorizedCron } from "@/lib/cronAuth";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await createBackup();
    return NextResponse.json({ status: "ok", ...result });
  } catch (err) {
    return NextResponse.json({ status: "error", error: err instanceof Error ? err.message : "onbekend" }, { status: 500 });
  }
}
