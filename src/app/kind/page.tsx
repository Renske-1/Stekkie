import Link from "next/link";
import { addDays, formatCurrency, formatDate } from "@/lib/format";
import { approvedBalance, freeBalance, goalProgress, goalSaved, pendingIncome, totalSaved } from "@/lib/kids";
import { kidAgendaItems } from "@/lib/kidAgenda";
import type { AgendaEvent } from "@/lib/agenda";
import { loadKidPage } from "./loader";

export const metadata = { title: "Start" };

const SOURCE_EMOJI = { gezin: "👨‍👩‍👧", ik: "⭐", verjaardag: "🎂" } as const;

export default async function KindStartPage() {
  const { kid, supabase, data, today, colors } = await loadKidPage();

  const { data: familyRows } = await supabase.from("calendar_events").select("*").limit(500);
  const agenda = kidAgendaItems({
    familyEvents: (familyRows ?? []) as AgendaEvent[],
    kidEvents: data.events,
    birthdays: data.birthdays,
    from: today,
    to: addDays(today, 7),
  }).slice(0, 5);

  const balance = approvedBalance(data.transactions);
  const waiting = pendingIncome(data.transactions);
  const activeGoals = data.goals.filter((g) => g.status === "actief");
  const proposed = data.goals.filter((g) => g.status === "voorstel").length;

  return (
    <>
      <section className={`rounded-3xl p-6 text-white shadow-md ${colors.bg}`}>
        <p className="text-sm font-medium opacity-90">Dit heb jij nu</p>
        <p className="mt-1 text-5xl font-extrabold tracking-tight">{formatCurrency(balance)}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium">
          <span>🛍️ Vrij: {formatCurrency(freeBalance(data.transactions, data.deposits))}</span>
          <span>🐷 In je potjes: {formatCurrency(totalSaved(data.deposits))}</span>
        </div>
      </section>

      {(waiting > 0 || proposed > 0) && (
        <section className={`rounded-3xl p-4 text-sm font-medium ${colors.soft}`}>
          ⏳ Je ouders moeten nog even kijken
          {waiting > 0 ? `: ${formatCurrency(waiting)} wacht op goedkeuring` : ""}
          {proposed > 0 ? `${waiting > 0 ? " en " : ": "}${proposed} spaarpotje${proposed > 1 ? "s" : ""}` : ""}.
        </section>
      )}

      <section className="rounded-3xl bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">🐷 Mijn spaarpotjes</h2>
          <Link href="/kind/sparen" className={`text-sm font-semibold ${colors.text}`}>
            Alles bekijken
          </Link>
        </div>
        {activeGoals.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Waar wil je voor sparen? Maak een spaarpotje bij Sparen!</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-4">
            {activeGoals.slice(0, 3).map((g) => {
              const saved = goalSaved(data.deposits, g.id);
              const p = goalProgress(g.target_amount, saved, g.needed_by, today);
              return (
                <li key={g.id}>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>
                      {g.emoji} {g.name}
                    </span>
                    <span>
                      {formatCurrency(saved)} / {formatCurrency(g.target_amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-black/10">
                    <div className={`h-full rounded-full ${colors.bg}`} style={{ width: `${p.pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-3xl bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">📅 Komende week</h2>
          <Link href="/kind/agenda" className={`text-sm font-semibold ${colors.text}`}>
            Agenda
          </Link>
        </div>
        {agenda.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Geen afspraken de komende week.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {agenda.map((item) => (
              <li key={item.key} className="flex items-center gap-3 text-sm">
                <span aria-hidden="true" className="text-lg">
                  {SOURCE_EMOJI[item.source]}
                </span>
                <span className="flex-1 font-medium">{item.title}</span>
                <span className="text-muted">
                  {item.date === today ? "Vandaag" : formatDate(item.date)} · {item.time}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-xs text-muted">Je ouders kunnen in Stekkie meekijken met alles wat je hier invult, {kid.name}.</p>
    </>
  );
}
