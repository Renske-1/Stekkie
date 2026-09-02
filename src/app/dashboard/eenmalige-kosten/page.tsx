import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { addOneTimeCost, deleteOneTimeCost, updateOneTimeCost } from "./actions";

export default async function EenmaligeKostenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("one_time_costs")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const openstaand = rows
    .filter((r) => r.status === "open")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Eenmalige kosten</h1>
        <p className="text-sm text-gray-500">
          Notaris, NHG en andere eenmalige kosten rond de aankoop van het huis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Nog open</p>
          <p className="mt-1 text-2xl font-semibold text-yellow-700">{formatCurrency(openstaand)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-gray-700">Nieuwe post</h2>
        <form action={addOneTimeCost} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs text-gray-500">Omschrijving</label>
            <input name="description" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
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
            <label className="text-xs text-gray-500">Status</label>
            <select name="status" required className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm">
              <option value="open">Open</option>
              <option value="betaald">Betaald</option>
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:col-span-3">
            <label className="text-xs text-gray-500">Betaald door</label>
            <input name="paid_by" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      <div className="rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500">
              <th className="px-5 py-3 font-medium">Omschrijving</th>
              <th className="px-5 py-3 text-right font-medium">Bedrag</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Betaald door</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-6 text-center text-gray-400">
                  Nog geen eenmalige kosten geregistreerd.
                </td>
              </tr>
            )}
            {rows.map((r) =>
              r.id === editId ? (
                <tr key={r.id} className="border-b border-gray-50 bg-gray-50 last:border-0">
                  <td colSpan={5} className="px-5 py-3">
                    <form
                      action={updateOneTimeCost.bind(null, r.id)}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                    >
                      <input
                        name="description"
                        defaultValue={r.description}
                        required
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm sm:col-span-2"
                      />
                      <input
                        type="number"
                        name="amount"
                        step="0.01"
                        min="0"
                        defaultValue={r.amount}
                        required
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                      />
                      <select
                        name="status"
                        defaultValue={r.status}
                        required
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                      >
                        <option value="open">Open</option>
                        <option value="betaald">Betaald</option>
                      </select>
                      <input
                        name="paid_by"
                        defaultValue={r.paid_by ?? ""}
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm sm:col-span-3"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                        >
                          Opslaan
                        </button>
                        <Link
                          href="/dashboard/eenmalige-kosten"
                          className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                          Annuleren
                        </Link>
                      </div>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={r.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-5 py-3">{r.description}</td>
                  <td className="px-5 py-3 text-right">{formatCurrency(Number(r.amount))}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        r.status === "betaald"
                          ? "bg-green-50 text-[var(--huis-groen)]"
                          : "bg-yellow-50 text-yellow-700"
                      }`}
                    >
                      {r.status === "betaald" ? "Betaald" : "Open"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{r.paid_by}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/dashboard/eenmalige-kosten?edit=${r.id}`}
                      className="mr-3 text-xs text-gray-400 hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </Link>
                    <form action={deleteOneTimeCost.bind(null, r.id)} className="inline">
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
      </div>
    </div>
  );
}
