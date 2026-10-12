import { formatCurrency, formatDate } from "@/lib/format";
import { roundMoney } from "@/lib/kids";
import { addEarning, withdrawRequest } from "../actions";
import { KidActionButton, KidForm, KidFormCard } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Bijbaan" };

export default async function BijbaanPage() {
  const { data, today, color, colors } = await loadKidPage();
  const jobs = data.transactions.filter((t) => t.kind === "bijbaan");
  const approved = jobs.filter((t) => t.status === "goedgekeurd");
  const thisMonth = approved.filter((t) => t.date.slice(0, 7) === today.slice(0, 7));
  const thisYear = approved.filter((t) => t.date.slice(0, 4) === today.slice(0, 4));
  const sum = (list: typeof jobs) => roundMoney(list.reduce((s, t) => s + t.amount, 0));

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">🧹 Bijbaan</h1>
        <p className="mt-1 text-sm text-muted">Schrijf op wat je hebt verdiend. Je ouders kijken even mee, daarna komt het bij je geld.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className={`rounded-2xl p-4 ${colors.soft}`}>
            <p className="text-xs font-medium text-muted">Deze maand</p>
            <p className="text-2xl font-extrabold">{formatCurrency(sum(thisMonth))}</p>
          </div>
          <div className={`rounded-2xl p-4 ${colors.soft}`}>
            <p className="text-xs font-medium text-muted">Dit jaar</p>
            <p className="text-2xl font-extrabold">{formatCurrency(sum(thisYear))}</p>
          </div>
        </div>
      </section>

      <KidFormCard title="Ik heb gewerkt of iets gekregen" emoji="✏️" color={color} defaultOpen>
        <KidForm
          color={color}
          action={addEarning}
          submitLabel="Opschrijven"
          success="Opgeschreven! Je ouders kijken er even naar."
          fields={[
            {
              name: "kind",
              label: "Wat is het?",
              type: "select",
              defaultValue: "bijbaan",
              options: [
                { value: "bijbaan", label: "Gewerkt (bijbaan, klusje)" },
                { value: "cadeau", label: "Cadeau of geld gekregen" },
              ],
            },
            { name: "note", label: "Waar was het voor?", required: true, maxLength: 120, placeholder: "Bijv. kranten bezorgd" },
            { name: "hours", label: "Uren (mag leeg)", type: "number", placeholder: "2", half: true },
            { name: "rate", label: "Uurloon € (mag leeg)", type: "number", placeholder: "5", half: true },
            { name: "amount", label: "Of een vast bedrag €", type: "number", placeholder: "10", half: true },
            { name: "date", label: "Wanneer?", type: "date", required: true, defaultValue: today, half: true },
          ]}
        />
        <p className="mt-3 text-xs text-muted">Vul uren én uurloon in, of alleen een vast bedrag.</p>
      </KidFormCard>

      <section className="rounded-3xl bg-surface p-5 shadow-sm">
        <h2 className="text-lg font-bold">Mijn verdiensten</h2>
        {jobs.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nog niets opgeschreven.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {jobs.slice(0, 30).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-base font-medium">{t.note}</span>
                  <span className="block text-xs text-muted">
                    {formatDate(t.date)}
                    {t.hours ? ` · ${t.hours} uur` : ""}
                    {t.status === "in_afwachting" ? " · wacht op je ouders" : t.status === "afgewezen" ? " · niet goedgekeurd" : " · goedgekeurd ✔"}
                  </span>
                  {t.status === "in_afwachting" && (
                    <KidActionButton action={withdrawRequest.bind(null, t.id)} label="Intrekken" success="Ingetrokken." confirm="Weet je het zeker?" />
                  )}
                </span>
                <span className={`shrink-0 text-lg font-bold ${t.status === "goedgekeurd" ? "text-[var(--huis-groen)]" : "text-muted line-through"}`}>
                  +{formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
