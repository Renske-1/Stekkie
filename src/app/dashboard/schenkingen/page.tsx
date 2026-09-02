import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/format";
import { addGift, deleteGift, updateGift } from "./actions";

export default async function SchenkingenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("gifts")
    .select("*")
    .order("date", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const ontvangen = rows
    .filter((r) => r.status === "ontvangen")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Gekregen schenkingen</h1>
        <p className="text-sm text-gray-500">Bijdragen van familie voor het huis.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Waarvan ontvangen</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">
            {formatCurrency(ontvangen)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-gray-700">Nieuwe schenking</h2>
        <form action={addGift} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Datum</label>
            <input
              type="date"
              name="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              required
              className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
            />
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
              <option value="ontvangen">Ontvangen</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Geregeld door</label>
            <input name="arranged_by" className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 sm:col-span-4 sm:w-fit"
          >
            Toevoegen
          </button>
        </form>
      </div>

      <div className="rounded-xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500">
              <th className="px-5 py-3 font-medium">Datum</th>
              <th className="px-5 py-3 text-right font-medium">Bedrag</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Geregeld door</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-6 text-center text-gray-400">
                  Nog geen schenkingen geregistreerd.
                </td>
              </tr>
            )}
            {rows.map((r) =>
              r.id === editId ? (
                <tr key={r.id} className="border-b border-gray-50 bg-gray-50 last:border-0">
                  <td colSpan={5} className="px-5 py-3">
                    <form
                      action={updateGift.bind(null, r.id)}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
                    >
                      <input
                        type="date"
                        name="date"
                        defaultValue={r.date}
                        required
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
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
                        <option value="ontvangen">Ontvangen</option>
                      </select>
                      <input
                        name="arranged_by"
                        defaultValue={r.arranged_by ?? ""}
                        className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                      />
                      <div className="flex gap-2 sm:col-span-4">
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                        >
                          Opslaan
                        </button>
                        <Link
                          href="/dashboard/schenkingen"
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
                  <td className="px-5 py-3 whitespace-nowrap">{formatDate(r.date)}</td>
                  <td className="px-5 py-3 text-right">{formatCurrency(Number(r.amount))}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        r.status === "ontvangen"
                          ? "bg-green-50 text-[var(--huis-groen)]"
                          : "bg-yellow-50 text-yellow-700"
                      }`}
                    >
                      {r.status === "ontvangen" ? "Ontvangen" : "Open"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{r.arranged_by}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/dashboard/schenkingen?edit=${r.id}`}
                      className="mr-3 text-xs text-gray-400 hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </Link>
                    <form action={deleteGift.bind(null, r.id)} className="inline">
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
