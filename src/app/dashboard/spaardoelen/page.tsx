import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, monthYearShort } from "@/lib/format";
import { addSavingsGoal, deleteSavingsGoal, updateSavingsGoal } from "./actions";

type SavingsGoal = {
  id: string;
  month: string;
  start_balance: number | null;
  monthly_goal: number;
  end_balance: number | null;
};

export default async function SpaardoelenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("savings_goals")
    .select("*")
    .order("month", { ascending: true });

  const rows = (data ?? []) as SavingsGoal[];

  const anchor = rows[0]?.start_balance ?? 0;
  const computed: Array<
    SavingsGoal & {
      begin: number;
      gespaard: number | null;
      behaald: boolean | null;
      verwacht: number;
      verschil: number | null;
    }
  > = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const previous = computed[i - 1];
    const begin = i === 0 ? anchor : (previous.end_balance ?? previous.verwacht);
    const doel = Number(row.monthly_goal);
    const eind = row.end_balance != null ? Number(row.end_balance) : null;
    const gespaard = eind != null ? eind - begin : null;
    const behaald = gespaard != null ? gespaard >= doel : null;
    const verwacht = i === 0 ? anchor + doel : previous.verwacht + doel;
    const verschil = gespaard != null ? gespaard - doel : null;

    computed.push({ ...row, begin, gespaard, behaald, verwacht, verschil });
  }

  const laatste = computed[computed.length - 1];
  const laatstBekend = [...computed].reverse().find((r) => r.end_balance != null);
  const actueelSaldo = laatstBekend ? Number(laatstBekend.end_balance) : anchor;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Spaardoelen</h1>
        <p className="text-sm text-muted">Maand voor maand bijhouden of je je spaardoel haalt.</p>
      </div>

      {laatste && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-sm text-muted">Actueel saldo</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
              {formatCurrency(actueelSaldo)}
            </p>
          </div>
          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-sm text-muted">Verwacht saldo (bij behalen doelen)</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">
              {formatCurrency(laatste.verwacht)}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe maand</h2>
        <form action={addSavingsGoal} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Maand</label>
            <input
              type="month"
              name="month"
              required
              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted">Doel per maand (€)</label>
            <input
              type="number"
              name="monthly_goal"
              step="0.01"
              min="0"
              required
              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs text-muted">
              Beginsaldo (alleen invullen bij de allereerste maand)
            </label>
            <input
              type="number"
              name="start_balance"
              step="0.01"
              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:col-span-4 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      <div className="rounded-xl bg-surface shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-5 py-3 font-medium">Maand</th>
              <th className="px-5 py-3 text-right font-medium">Begin</th>
              <th className="px-5 py-3 text-right font-medium">Doel</th>
              <th className="px-5 py-3 text-right font-medium">Eind</th>
              <th className="px-5 py-3 text-right font-medium">Gespaard</th>
              <th className="px-5 py-3 font-medium">Behaald</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {computed.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-6 text-center text-muted">
                  Nog geen maanden toegevoegd.
                </td>
              </tr>
            )}
            {computed.map((row) =>
              row.id === editId ? (
                <tr key={row.id} className="border-b border-border bg-black/5 last:border-0">
                  <td colSpan={7} className="px-5 py-3">
                    <form
                      action={updateSavingsGoal.bind(null, row.id)}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                    >
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-muted">Maand</label>
                        <input
                          type="month"
                          name="month"
                          defaultValue={row.month.slice(0, 7)}
                          required
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-muted">Doel per maand (€)</label>
                        <input
                          type="number"
                          name="monthly_goal"
                          step="0.01"
                          min="0"
                          defaultValue={row.monthly_goal}
                          required
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-muted">Beginsaldo (1e maand)</label>
                        <input
                          type="number"
                          name="start_balance"
                          step="0.01"
                          defaultValue={row.start_balance ?? ""}
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-muted">Eindsaldo</label>
                        <input
                          type="number"
                          name="end_balance"
                          step="0.01"
                          defaultValue={row.end_balance ?? ""}
                          placeholder="nog niet bekend"
                          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex gap-2 sm:col-span-4">
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                        >
                          Opslaan
                        </button>
                        <Link
                          href="/dashboard/spaardoelen"
                          className="rounded-lg border border-border bg-surface px-4 py-1.5 text-sm text-muted hover:bg-black/5"
                        >
                          Annuleren
                        </Link>
                      </div>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={row.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 whitespace-nowrap capitalize">
                    {monthYearShort(row.month)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-muted">{formatCurrency(row.begin)}</td>
                  <td className="px-5 py-2.5 text-right text-muted">
                    {formatCurrency(Number(row.monthly_goal))}
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    {row.end_balance != null ? formatCurrency(Number(row.end_balance)) : (
                      <span className="text-muted">nog niet bekend</span>
                    )}
                  </td>
                  <td
                    className={`px-5 py-2.5 text-right ${
                      row.gespaard == null ? "text-muted" : row.gespaard >= 0 ? "text-[var(--huis-groen)]" : "text-danger"
                    }`}
                  >
                    {row.gespaard != null ? formatCurrency(row.gespaard) : "–"}
                  </td>
                  <td className="px-5 py-2.5">
                    {row.behaald == null ? (
                      <span className="text-muted">–</span>
                    ) : (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          row.behaald ? "bg-success/10 text-[var(--huis-groen)]" : "bg-danger/10 text-danger"
                        }`}
                      >
                        {row.behaald ? "Ja" : "Nee"}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-2.5 text-right whitespace-nowrap">
                    <Link
                      href={`/dashboard/spaardoelen?edit=${row.id}`}
                      className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </Link>
                    <form action={deleteSavingsGoal.bind(null, row.id)} className="inline">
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
    </div>
  );
}
