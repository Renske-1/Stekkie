import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import {
  BUDGET_SECTIONS,
  BUDGET_SECTION_LABEL,
  EXPENSE_SECTIONS,
  FREQUENTIE_LABEL,
  monthlyAmount,
} from "@/lib/budget";
import Link from "next/link";
import { addBudgetItem, deleteBudgetItem, updateBudgetItem } from "./actions";

type BudgetItem = {
  id: string;
  section: string;
  name: string;
  amount: number;
  frequency: string;
};

export default async function BudgetPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("budget_items")
    .select("*")
    .order("created_at", { ascending: true });

  const items = (data ?? []) as BudgetItem[];

  const bySection = new Map<string, BudgetItem[]>();
  for (const item of items) {
    const list = bySection.get(item.section) ?? [];
    list.push(item);
    bySection.set(item.section, list);
  }

  const sectionTotal = (section: string) =>
    (bySection.get(section) ?? []).reduce(
      (sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency),
      0,
    );

  const totaalInkomen = sectionTotal("inkomen");
  const totaalSparen = sectionTotal("sparen");
  const totaalUitgaven = EXPENSE_SECTIONS.reduce((sum, s) => sum + sectionTotal(s), 0);
  const saldo = totaalInkomen - totaalSparen - totaalUitgaven;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Vast budget</h1>
        <p className="text-sm text-gray-500">
          Terugkerende inkomsten en uitgaven, automatisch omgerekend naar een maandbedrag.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Inkomen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalInkomen)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Sparen / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalSparen)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Uitgaven / maand</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalUitgaven)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">{saldo >= 0 ? "Overschot" : "Tekort"} / maand</p>
          <p className={`mt-1 text-xl font-semibold ${saldo >= 0 ? "text-[var(--huis-groen)]" : "text-red-600"}`}>
            {formatCurrency(saldo)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-gray-700">Nieuwe post toevoegen</h2>
        <form action={addBudgetItem} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Categorie</label>
            <select name="section" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
              {BUDGET_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {BUDGET_SECTION_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs text-gray-500">Naam</label>
            <input name="name" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Bedrag (€)</label>
            <input
              type="number"
              name="amount"
              step="0.01"
              min="0"
              required
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Frequentie</label>
            <select name="frequency" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
              {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      {BUDGET_SECTIONS.map((section) => {
        const sectionItems = bySection.get(section) ?? [];
        return (
          <div key={section} className="rounded-xl bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
              <h3 className="text-sm font-medium text-gray-700">{BUDGET_SECTION_LABEL[section]}</h3>
              <span className="text-sm font-semibold text-gray-700">
                {formatCurrency(sectionTotal(section))} / maand
              </span>
            </div>
            {sectionItems.length === 0 ? (
              <p className="px-5 py-4 text-sm text-gray-400">Nog geen posten.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {sectionItems.map((item) =>
                    item.id === editId ? (
                      <tr key={item.id} className="border-b border-gray-50 bg-gray-50 last:border-0">
                        <td colSpan={4} className="px-5 py-3">
                          <form
                            action={updateBudgetItem.bind(null, item.id)}
                            className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                          >
                            <select
                              name="section"
                              defaultValue={item.section}
                              required
                              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                            >
                              {BUDGET_SECTIONS.map((s) => (
                                <option key={s} value={s}>
                                  {BUDGET_SECTION_LABEL[s]}
                                </option>
                              ))}
                            </select>
                            <input
                              name="name"
                              defaultValue={item.name}
                              required
                              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                            />
                            <input
                              type="number"
                              name="amount"
                              step="0.01"
                              min="0"
                              defaultValue={item.amount}
                              required
                              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                            />
                            <select
                              name="frequency"
                              defaultValue={item.frequency}
                              required
                              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                            >
                              {Object.entries(FREQUENTIE_LABEL).map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </select>
                            <div className="flex gap-2 sm:col-span-4">
                              <button
                                type="submit"
                                className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                              >
                                Opslaan
                              </button>
                              <Link
                                href="/dashboard/budget"
                                className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                              >
                                Annuleren
                              </Link>
                            </div>
                          </form>
                        </td>
                      </tr>
                    ) : (
                      <tr key={item.id} className="border-b border-gray-50 last:border-0">
                        <td className="px-5 py-2.5">{item.name}</td>
                        <td className="px-5 py-2.5 text-gray-500">
                          {formatCurrency(Number(item.amount))} / {FREQUENTIE_LABEL[item.frequency]}
                        </td>
                        <td className="px-5 py-2.5 text-right text-gray-700">
                          {item.frequency === "maand"
                            ? "–"
                            : `${formatCurrency(monthlyAmount(Number(item.amount), item.frequency))} / maand`}
                        </td>
                        <td className="px-5 py-2.5 text-right whitespace-nowrap">
                          <Link
                            href={`/dashboard/budget?edit=${item.id}`}
                            className="mr-3 text-xs text-gray-400 hover:text-[var(--huis-accent)]"
                          >
                            Bewerken
                          </Link>
                          <form action={deleteBudgetItem.bind(null, item.id)} className="inline">
                            <button type="submit" className="text-xs text-gray-400 hover:text-red-600">
                              Verwijderen
                            </button>
                          </form>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            )}
          </div>
        );
      })}
    </div>
  );
}
