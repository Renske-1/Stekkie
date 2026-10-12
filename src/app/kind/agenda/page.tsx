import { addDays, formatDate } from "@/lib/format";
import type { AgendaEvent } from "@/lib/agenda";
import { kidAgendaItems, type KidAgendaItem } from "@/lib/kidAgenda";
import { addKidEvent, deleteKidEvent } from "../actions";
import { KidActionButton, KidForm, KidFormCard } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Agenda" };

const SOURCE = {
  gezin: { emoji: "👨‍👩‍👧", label: "Gezin" },
  ik: { emoji: "⭐", label: "Van mij" },
  verjaardag: { emoji: "🎂", label: "Verjaardag" },
} as const;

export default async function KindAgendaPage() {
  const { supabase, data, today, color, colors } = await loadKidPage();
  const { data: familyRows } = await supabase.from("calendar_events").select("*").limit(1000);

  const items = kidAgendaItems({
    familyEvents: (familyRows ?? []) as AgendaEvent[],
    kidEvents: data.events,
    birthdays: data.birthdays,
    from: today,
    to: addDays(today, 90),
  });

  const byDay = new Map<string, KidAgendaItem[]>();
  for (const item of items) byDay.set(item.date, [...(byDay.get(item.date) ?? []), item]);

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">📅 Agenda</h1>
        <p className="mt-1 text-sm text-muted">
          Hier staan de afspraken van het gezin die je ouders met je delen, je eigen afspraken en verjaardagen. Je ouders zien jouw afspraken ook.
        </p>
      </section>

      <KidFormCard title="Afspraak toevoegen" emoji="➕" color={color}>
        <KidForm
          color={color}
          action={addKidEvent}
          submitLabel="Toevoegen"
          success="Toegevoegd!"
          fields={[
            { name: "title", label: "Wat is het?", required: true, maxLength: 100, placeholder: "Bijv. zwemles" },
            { name: "date", label: "Wanneer?", type: "date", required: true, defaultValue: today, half: true },
            { name: "end_date", label: "Tot en met (mag leeg)", type: "date", half: true },
            { name: "all_day", label: "De hele dag", type: "checkbox", defaultValue: true },
            { name: "start_time", label: "Vanaf (alleen als niet de hele dag)", type: "time", half: true },
            { name: "end_time", label: "Tot", type: "time", half: true },
            { name: "note", label: "Opmerking", maxLength: 300 },
            { name: "shared", label: "Laat het ook zien in de agenda van mijn ouders", type: "checkbox", defaultValue: true },
          ]}
        />
      </KidFormCard>

      {items.length === 0 ? (
        <p className="text-center text-sm text-muted">Geen afspraken de komende tijd.</p>
      ) : (
        [...byDay.entries()].map(([date, list]) => (
          <section key={date} className="rounded-3xl bg-surface p-5 shadow-sm">
            <h2 className={`text-base font-bold ${colors.text}`}>{date === today ? "Vandaag" : date === addDays(today, 1) ? "Morgen" : formatDate(date)}</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {list.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <span className="text-xl" aria-hidden="true">
                    {SOURCE[item.source].emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">{item.title}</span>
                    <span className="block text-xs text-muted">
                      {item.time} · {SOURCE[item.source].label}
                    </span>
                  </span>
                  {item.eventId && (
                    <KidActionButton action={deleteKidEvent.bind(null, item.eventId)} label="Weghalen" success="Weggehaald." confirm="Deze afspraak weghalen?" />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
