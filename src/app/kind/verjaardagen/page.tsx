import { formatCurrency, formatDate } from "@/lib/format";
import { nextBirthday } from "@/lib/kids";
import { addBirthday, deleteBirthday } from "../actions";
import { KidActionButton, KidForm, KidFormCard } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Verjaardagen" };

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

export default async function VerjaardagenPage() {
  const { data, today, color, colors } = await loadKidPage();

  const list = data.birthdays
    .map((b) => ({ b, next: nextBirthday({ month: b.birth_month, day: b.birth_day, year: b.birth_year }, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil);

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">🎂 Verjaardagen</h1>
        <p className="mt-1 text-sm text-muted">Vergeet nooit meer wie er jarig is, en bedenk op tijd een cadeautje.</p>
      </section>

      <KidFormCard title="Verjaardag toevoegen" emoji="🎈" color={color} defaultOpen={list.length === 0}>
        <KidForm
          color={color}
          action={addBirthday}
          submitLabel="Toevoegen"
          success="Toegevoegd!"
          fields={[
            { name: "name", label: "Wie is er jarig?", required: true, maxLength: 60, placeholder: "Bijv. Oma" },
            { name: "birth_day", label: "Dag", type: "number", required: true, placeholder: "14", half: true },
            {
              name: "birth_month",
              label: "Maand",
              type: "select",
              defaultValue: "1",
              options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
              half: true,
            },
            { name: "birth_year", label: "Geboortejaar (mag leeg)", type: "number", placeholder: "2015", half: true },
            { name: "budget", label: "Budget cadeau € (mag leeg)", type: "number", placeholder: "10", half: true },
            { name: "gift_idea", label: "Cadeau-idee", maxLength: 200, placeholder: "Bijv. een boek over dino's" },
          ]}
        />
      </KidFormCard>

      {list.length === 0 ? (
        <p className="text-center text-sm text-muted">Nog geen verjaardagen.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map(({ b, next }) => (
            <li key={b.id} className="rounded-3xl bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">
                    {b.name}
                    {next.turning ? ` wordt ${next.turning}` : ""}
                  </p>
                  <p className="text-sm text-muted">{formatDate(next.date)}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${colors.soft}`}>
                  {next.daysUntil === 0 ? "Vandaag! 🎉" : next.daysUntil === 1 ? "Morgen" : `Over ${next.daysUntil} dagen`}
                </span>
              </div>
              {(b.gift_idea || b.budget !== null) && (
                <p className="mt-2 text-sm">
                  🎁 {b.gift_idea ?? "Cadeau"}
                  {b.budget !== null ? ` · budget ${formatCurrency(b.budget)}` : ""}
                </p>
              )}
              <div className="mt-2">
                <KidActionButton action={deleteBirthday.bind(null, b.id)} label="Weghalen" success="Weggehaald." confirm="Deze verjaardag weghalen?" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
