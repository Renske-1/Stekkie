import { formatCurrency, formatDate } from "@/lib/format";
import { allowanceStatus, approvedBalance, freeBalance, KID_TX_LABEL, pendingIncome } from "@/lib/kids";
import { addSpending, withdrawRequest } from "../actions";
import { KidActionButton, KidForm, KidFormCard } from "../KidUi";
import { loadKidPage } from "../loader";

export const metadata = { title: "Zakgeld" };

export default async function ZakgeldPage() {
  const { kid, data, today, color, colors } = await loadKidPage();
  const lastPaid = data.transactions.find((t) => t.kind === "zakgeld" && t.status === "goedgekeurd")?.date ?? null;
  const amount = kid.allowance_amount === null ? null : Number(kid.allowance_amount);
  const allowance = allowanceStatus(amount, kid.allowance_period, lastPaid, today);

  return (
    <>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">💰 Zakgeld</h1>
        <div className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className={`rounded-2xl p-4 ${colors.soft}`}>
            <p className="text-xs font-medium text-muted">Totaal</p>
            <p className="text-2xl font-extrabold">{formatCurrency(approvedBalance(data.transactions))}</p>
          </div>
          <div className={`rounded-2xl p-4 ${colors.soft}`}>
            <p className="text-xs font-medium text-muted">Vrij te besteden</p>
            <p className="text-2xl font-extrabold">{formatCurrency(freeBalance(data.transactions, data.deposits))}</p>
          </div>
        </div>
        {amount ? (
          <p className="mt-4 text-sm text-muted">
            Je krijgt {formatCurrency(amount)} per {kid.allowance_period}.{" "}
            {allowance.due ? "Je zakgeld staat klaar bij je ouders!" : allowance.nextDate ? `Volgende keer: ${formatDate(allowance.nextDate)}.` : ""}
          </p>
        ) : (
          <p className="mt-4 text-sm text-muted">Je krijgt nog geen vast zakgeld. Vraag het je ouders!</p>
        )}
        {pendingIncome(data.transactions) > 0 && (
          <p className="mt-2 text-sm font-medium">⏳ {formatCurrency(pendingIncome(data.transactions))} wacht nog op je ouders.</p>
        )}
      </section>

      <KidFormCard title="Ik heb geld uitgegeven" emoji="🛒" color={color}>
        <KidForm
          color={color}
          action={addSpending}
          submitLabel="Opschrijven"
          success="Opgeschreven!"
          fields={[
            { name: "amount", label: "Hoeveel? (€)", type: "number", required: true, placeholder: "2,50", half: true },
            { name: "date", label: "Wanneer?", type: "date", required: true, defaultValue: today, half: true },
            { name: "note", label: "Waarvoor?", required: true, maxLength: 120, placeholder: "Bijv. ijsje" },
          ]}
        />
      </KidFormCard>

      <section className="rounded-3xl bg-surface p-5 shadow-sm">
        <h2 className="text-lg font-bold">📒 Mijn geldboekje</h2>
        {data.transactions.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Hier komt alles te staan wat erbij en eraf gaat.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {data.transactions.slice(0, 40).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-base font-medium">{t.note || KID_TX_LABEL[t.kind]}</span>
                  <span className="block text-xs text-muted">
                    {formatDate(t.date)} · {KID_TX_LABEL[t.kind]}
                    {t.status === "in_afwachting" ? " · wacht op je ouders" : t.status === "afgewezen" ? " · niet goedgekeurd" : ""}
                  </span>
                  {t.status === "in_afwachting" && (
                    <KidActionButton action={withdrawRequest.bind(null, t.id)} label="Intrekken" success="Ingetrokken." confirm="Weet je het zeker?" />
                  )}
                </span>
                <span
                  className={`shrink-0 text-lg font-bold ${
                    t.status !== "goedgekeurd" ? "text-muted line-through" : t.amount < 0 ? "text-danger" : "text-[var(--huis-groen)]"
                  }`}
                >
                  {t.amount > 0 ? "+" : ""}
                  {formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
