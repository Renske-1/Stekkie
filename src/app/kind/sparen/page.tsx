import { formatCurrency, formatDate } from "@/lib/format";
import { freeBalance, goalProgress, goalSaved } from "@/lib/kids";
import { addGoal, deleteGoal, moveMoney } from "../actions";
import { KidActionButton, KidForm, KidFormCard, PotjeMoney } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Sparen" };

const POTJE_EMOJIS = ["🎮", "🚲", "📱", "👟", "🧸", "🎧", "⚽", "🎨", "🎁", "✈️"];

export default async function SparenPage() {
  const { data, today, color, colors } = await loadKidPage();
  const free = freeBalance(data.transactions, data.deposits);
  

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">🐷 Sparen</h1>
        <p className="mt-1 text-sm text-muted">Waar wil je voor sparen? Maak een spaarpotje, je ouders keuren het goed, en dan kun je er geld in stoppen.</p>
        <p className={`mt-4 inline-block rounded-2xl px-4 py-2 text-base font-semibold ${colors.soft}`}>
          Vrij om te sparen: {formatCurrency(free)}
        </p>
      </section>

      <KidFormCard title="Nieuw spaarpotje" emoji="✨" color={color} defaultOpen={data.goals.length === 0}>
        <KidForm
          color={color}
          action={addGoal}
          submitLabel="Spaarpotje voorstellen"
          success="Gelukt! Je ouders kijken er even naar."
          fields={[
            { name: "name", label: "Wat wil je kopen?", required: true, maxLength: 60, placeholder: "Bijv. nieuwe fiets" },
            {
              name: "emoji",
              label: "Plaatje",
              type: "select",
              defaultValue: POTJE_EMOJIS[0],
              options: POTJE_EMOJIS.map((e) => ({ value: e, label: e })),
              half: true,
            },
            { name: "target_amount", label: "Hoeveel kost het? (€)", type: "number", required: true, placeholder: "150", half: true },
            { name: "needed_by", label: "Wanneer heb ik het nodig?", type: "date", half: true },
            { name: "needs", label: "Wat heb ik er voor nodig?", maxLength: 200, placeholder: "Bijv. 40 euro van mezelf, rest van opa" },
          ]}
        />
      </KidFormCard>

      {data.goals.length === 0 ? (
        <p className="text-center text-sm text-muted">Je hebt nog geen spaarpotjes.</p>
      ) : (
        data.goals.map((g) => {
          const saved = goalSaved(data.deposits, g.id);
          const p = goalProgress(g.target_amount, saved, g.needed_by, today);
          return (
            <section key={g.id} className="rounded-3xl bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold">
                  {g.emoji} {g.name}
                </h2>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${colors.soft}`}>
                  {g.status === "voorstel" ? "Wacht op je ouders" : g.status === "actief" ? "Aan het sparen" : g.status === "gekocht" ? "Gekocht! 🎉" : "Niet goedgekeurd"}
                </span>
              </div>

              <div className="mt-3 h-4 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}>
                <div className={`h-full rounded-full ${colors.bg}`} style={{ width: `${p.pct}%` }} />
              </div>
              <p className="mt-2 text-base font-semibold">
                {formatCurrency(saved)} <span className="font-normal text-muted">van {formatCurrency(g.target_amount)}</span>
              </p>

              {g.needs && <p className="mt-1 text-sm text-muted">Nodig: {g.needs}</p>}
              {g.needed_by && g.status === "actief" && (
                <p className="mt-1 text-sm text-muted">
                  Nodig vóór {formatDate(g.needed_by)}
                  {p.overdue
                    ? ". De datum is al voorbij."
                    : p.perWeek
                      ? `. Spaar ongeveer ${formatCurrency(p.perWeek)} per week (${formatCurrency(p.perMonth ?? 0)} per maand).`
                      : ""}
                </p>
              )}
              {p.reached && g.status === "actief" && <p className="mt-2 text-base font-semibold">🎉 Het bedrag is bereikt! Vraag je ouders om het te kopen.</p>}

              {g.status === "actief" && (
                <div className="mt-3">
                  <PotjeMoney goalId={g.id} color={color} moveMoney={moveMoney} />
                </div>
              )}
              {g.status !== "gekocht" && (
                <div className="mt-3">
                  <KidActionButton
                    action={deleteGoal.bind(null, g.id)}
                    label="Spaarpotje weggooien"
                    success="Weggegooid. Wat erin zat is weer vrij."
                    confirm="Weet je het zeker? Het geld uit dit potje is dan weer vrij."
                  />
                </div>
              )}
            </section>
          );
        })
      )}
    </>
  );
}
