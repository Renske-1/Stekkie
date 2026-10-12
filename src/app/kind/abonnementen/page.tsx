import { formatCurrency } from "@/lib/format";
import { monthlyCost, PERIOD_LABEL, subscriptionsMonthly } from "@/lib/kids";
import { addSubscription, deleteSubscription } from "../actions";
import { KidActionButton, KidForm, KidFormCard } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Abonnementen" };

const EMOJIS = ["📱", "🎵", "🎮", "📺", "📚", "⚽", "🎬", "☁️"];

export default async function AbonnementenPage() {
  const { data, color, colors } = await loadKidPage();
  const monthly = subscriptionsMonthly(data.subscriptions);

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">📱 Abonnementen</h1>
        <p className="mt-1 text-sm text-muted">Betaal je elke week, maand of jaar voor iets, zoals een spelletje of muziek? Zet het hier, dan zie je wat het kost.</p>
        <div className={`mt-4 rounded-2xl p-4 text-center ${colors.soft}`}>
          <p className="text-xs font-medium text-muted">Samen per maand</p>
          <p className="text-3xl font-extrabold">{formatCurrency(monthly)}</p>
          <p className="text-xs text-muted">Dat is {formatCurrency(monthly * 12)} per jaar</p>
        </div>
      </section>

      <KidFormCard title="Abonnement toevoegen" emoji="➕" color={color} defaultOpen={data.subscriptions.length === 0}>
        <KidForm
          color={color}
          action={addSubscription}
          submitLabel="Toevoegen"
          success="Toegevoegd!"
          fields={[
            { name: "name", label: "Waar is het voor?", required: true, maxLength: 60, placeholder: "Bijv. Spotify" },
            {
              name: "emoji",
              label: "Plaatje",
              type: "select",
              defaultValue: EMOJIS[0],
              options: EMOJIS.map((e) => ({ value: e, label: e })),
              half: true,
            },
            { name: "amount", label: "Wat kost het? (€)", type: "number", required: true, placeholder: "4,99", half: true },
            {
              name: "period",
              label: "Hoe vaak?",
              type: "select",
              defaultValue: "maand",
              options: [
                { value: "week", label: "Elke week" },
                { value: "maand", label: "Elke maand" },
                { value: "jaar", label: "Elk jaar" },
              ],
            },
            { name: "note", label: "Opmerking", maxLength: 200, placeholder: "Bijv. betaalt papa" },
          ]}
        />
      </KidFormCard>

      {data.subscriptions.length === 0 ? (
        <p className="text-center text-sm text-muted">Je hebt nog geen abonnementen.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.subscriptions.map((s) => (
            <li key={s.id} className="flex items-center gap-4 rounded-3xl bg-surface p-5 shadow-sm">
              <span className="text-3xl" aria-hidden="true">
                {s.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{s.name}</p>
                <p className="text-sm text-muted">
                  {formatCurrency(s.amount)} {PERIOD_LABEL[s.period]}
                  {s.period !== "maand" ? ` · ongeveer ${formatCurrency(monthlyCost(s.amount, s.period))} per maand` : ""}
                </p>
                {s.note && <p className="text-xs text-muted">{s.note}</p>}
              </div>
              <KidActionButton action={deleteSubscription.bind(null, s.id)} label="Weghalen" success="Weggehaald." confirm="Dit abonnement weghalen?" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
