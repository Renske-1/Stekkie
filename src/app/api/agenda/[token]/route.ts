import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { buildIcs, type IcsBirthday } from "@/lib/ics";
import type { AgendaEvent } from "@/lib/agenda";

const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;

/**
 * De agenda als abonnement (.ics) voor iCloud, Google Agenda of Outlook. Geen inlog: het geheime token in de
 * link bepaalt welk huishouden. Een onbekend of verouderd token geeft altijd hetzelfde antwoord.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token: raw } = await params;
  const token = raw.replace(/\.ics$/i, "");
  const notFound = () => new NextResponse("Niet gevonden.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  if (!TOKEN.test(token)) return notFound();

  const admin = createServiceClient();
  const { data: settings } = await admin
    .from("household_settings")
    .select("owner_id")
    .eq("agenda_token", token)
    .maybeSingle();
  if (!settings) return notFound();

  const ownerId = settings.owner_id as string;
  const [{ data: events }, { data: split }, { data: birthdays }] = await Promise.all([
    admin.from("calendar_events").select("*").eq("user_id", ownerId).order("date").limit(5000),
    admin.from("household_split").select("person1_name, person2_name").eq("user_id", ownerId).maybeSingle(),
    admin.from("birthdays").select("id, name, month, day, birth_year").eq("user_id", ownerId).limit(2000),
  ]);

  const ics = buildIcs((events ?? []) as AgendaEvent[], {
    person1: split?.person1_name ?? "Persoon 1",
    person2: split?.person2_name ?? "Persoon 2",
  }, new Date(), (birthdays ?? []) as IcsBirthday[]);

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="stekkie-agenda.ics"',
      "Cache-Control": "private, max-age=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
