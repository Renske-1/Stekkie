import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { computeRemindersForUser } from "@/lib/notifications";
import { sendPush } from "@/lib/push";
import { resolveHouseholdOwner } from "@/lib/household";
import { savePotMonths } from "@/lib/potsData";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { isAllowedPushEndpoint } from "@/lib/pushEndpoint";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  // Los van de meldingen: gaat hier iets mis, dan moeten die gewoon doorgaan. Morgen volgt vanzelf een nieuwe poging.
  const potjes = await savePotMonths(supabase).catch(() => 0);

  const { data: subs, error } = await supabase.from("push_subscriptions").select("*");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const userIds = [...new Set((subs ?? []).map((s) => s.user_id as string))];

  let sent = 0;
  let removed = 0;

  for (const userId of userIds) {
    const reminders = await computeRemindersForUser(supabase, await resolveHouseholdOwner(supabase, userId));
    if (reminders.length === 0) continue;

    const { data: alreadySent } = await supabase
      .from("push_notifications_sent")
      .select("reminder_id")
      .eq("user_id", userId);
    const alreadySentIds = new Set((alreadySent ?? []).map((r) => r.reminder_id as string));

    const nieuw = reminders.filter((r) => !alreadySentIds.has(r.id));
    if (nieuw.length === 0) continue;

    const userSubs = (subs ?? []).filter((s) => s.user_id === userId);

    for (const reminder of nieuw) {
      let deliveredToAny = false;
      for (const sub of userSubs) {
        // Oude of ongeldige adressen nooit aanroepen (zie pushEndpoint.ts); ruim ze meteen op.
        if (!isAllowedPushEndpoint(sub.endpoint)) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
          removed += 1;
          continue;
        }
        const result = await sendPush(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
          { title: "Stekkie", body: reminder.message, href: reminder.href },
        );
        if (result === "gone") {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
          removed += 1;
        } else {
          deliveredToAny = true;
          sent += 1;
        }
      }
      if (deliveredToAny) {
        await supabase.from("push_notifications_sent").insert({ user_id: userId, reminder_id: reminder.id });
      }
    }
  }

  return NextResponse.json({ status: "ok", gebruikers: userIds.length, verstuurd: sent, opgeruimd: removed, potjes });
}
