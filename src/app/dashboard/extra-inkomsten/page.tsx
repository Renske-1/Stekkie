import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency, formatDate, monthLabel } from "@/lib/format";
import { addIncome, deleteIncome, updateIncome } from "./actions";

export default async function ExtraInkomstenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("extra_income")
    .select("*")
    .order("week_start", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const deMaand = currentMonth();
  const dezeMaand = rows
    .filter((r) => r.week_start.slice(0, 7) === deMaand)
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const byMonth = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = r.week_start.slice(0, 7);
    const list = byMonth.get(key) ?? [];
    list.push(r);
    byMonth.set(key, list);
  }
  const groups = [...byMonth.entries()].sort(([a], [b]) => b.localeCompare(a));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Extra inkomsten</h1>
        <p className="text-sm text-muted">
          Bijverdiensten bijhouden — bijbaan, freelance werk, of iets anders.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal verdiend</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(totaal)}</p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Deze maand</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">{formatCurrency(dezeMaand)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Inkomsten invullen</h2>
        <form action={addIncome} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Week van</label>
            <input
              type="date"
              name="week_start"
              defaultValue={new Date().toISOString().slice(0, 10)}
              required
              className="rounded-lg border border-border px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Bedrag (€)</label>
            <input
              type="number"
              name="amount"
              step="0.01"
              min="0"
              required
              className="rounded-lg border border-border px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Uren (optioneel)</label>
            <input
              type="number"
              name="hours"
              step="0.25"
              min="0"
              className="rounded-lg border border-border px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Notitie (optioneel)</label>
            <input name="note" className="rounded-lg border border-border px-2 py-1.5 text-sm" />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:col-span-4 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-muted">Nog geen inkomsten ingevuld.</p>
      ) : (
        groups.map(([month, items]) => {
          const subtotaal = items.reduce((sum, r) => sum + Number(r.amount), 0);
          return (
            <div key={month} className="rounded-xl bg-surface shadow-sm">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <h3 className="text-sm font-medium text-foreground capitalize">{monthLabel(month)}</h3>
                <span className="text-sm font-medium text-[var(--huis-groen)]">{formatCurrency(subtotaal)}</span>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {items.map((r) =>
                    r.id === editId ? (
                      <tr key={r.id} className="border-b border-border bg-black/5 last:border-0">
                        <td className="px-5 py-3">
                          <form
                            action={updateIncome.bind(null, r.id)}
                            className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                          >
                            <input
                              type="date"
                              name="week_start"
                              defaultValue={r.week_start}
                              required
                              className="rounded-lg border border-border px-2 py-1.5 text-sm"
                            />
                            <input
                              type="number"
                              name="amount"
                              step="0.01"
                              min="0"
                              defaultValue={r.amount}
                              required
                              className="rounded-lg border border-border px-2 py-1.5 text-sm"
                            />
                            <input
                              type="number"
                              name="hours"
                              step="0.25"
                              min="0"
                              defaultValue={r.hours ?? ""}
                              className="rounded-lg border border-border px-2 py-1.5 text-sm"
                            />
                            <input
                              name="note"
                              defaultValue={r.note ?? ""}
                              className="rounded-lg border border-border px-2 py-1.5 text-sm"
                            />
                            <div className="flex gap-2 sm:col-span-4">
                              <button
                                type="submit"
                                className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                              >
                                Opslaan
                              </button>
                              <Link
                                href="/dashboard/extra-inkomsten"
                                className="rounded-lg border border-border px-4 py-1.5 text-sm text-muted hover:bg-black/5"
                              >
                                Annuleren
                              </Link>
                            </div>
                          </form>
                        </td>
                      </tr>
                    ) : (
                      <tr key={r.id} className="border-b border-border last:border-0">
                        <td className="px-5 py-3 whitespace-nowrap">{formatDate(r.week_start)}</td>
                        <td className="px-5 py-3 text-right font-medium">{formatCurrency(Number(r.amount))}</td>
                        <td className="px-5 py-3 text-muted">{r.hours ? `${r.hours} uur` : ""}</td>
                        <td className="px-5 py-3 text-muted">{r.note}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <Link
                            href={`/dashboard/extra-inkomsten?edit=${r.id}`}
                            className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                          >
                            Bewerken
                          </Link>
                          <form action={deleteIncome.bind(null, r.id)} className="inline">
                            <button type="submit" className="text-xs text-muted hover:text-danger">
                              Verwijderen
                            </button>
                          </form>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          );
        })
      )}
    </div>
  );
}
