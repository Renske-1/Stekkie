import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/format";
import { deleteBuildCost, getReceiptUrl } from "./actions";
import { AddCostForm, EditCostForm } from "./CostForms";

export default async function KostenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("build_costs")
    .select("*")
    .order("date", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const betaald = rows
    .filter((r) => r.status === "betaald")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const receiptUrls = new Map<string, string>();
  for (const r of rows) {
    if (r.receipt_path) {
      const url = await getReceiptUrl(r.receipt_path);
      if (url) receiptUrls.set(r.id, url);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Gemaakte kosten</h1>
        <p className="text-sm text-gray-500">Alle kosten rond de bouw en verbouwing van het huis.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Totaal (gepland + betaald)</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Waarvan al betaald</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(betaald)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-gray-700">Nieuwe kostenpost</h2>
        <AddCostForm />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-4 text-sm text-gray-400 shadow-sm">
          Nog geen kosten geregistreerd.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => {
            if (r.id === editId) {
              return (
                <div key={r.id} className="rounded-xl bg-gray-50 p-4 shadow-sm">
                  <EditCostForm row={r} />
                </div>
              );
            }

            return (
              <div key={r.id} className="flex flex-col gap-2 rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-gray-800">{r.description || r.category}</p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                      r.status === "betaald"
                        ? "bg-green-50 text-[var(--huis-groen)]"
                        : "bg-yellow-50 text-yellow-700"
                    }`}
                  >
                    {r.status === "betaald" ? "Betaald" : "Gepland"}
                  </span>
                </div>
                <p className="text-xl font-semibold text-[var(--huis-donker)]">
                  {formatCurrency(Number(r.amount))}
                </p>
                <p className="text-xs text-gray-400">
                  {r.category} · {formatDate(r.date)}
                  {receiptUrls.has(r.id) && (
                    <>
                      {" · "}
                      <a
                        href={receiptUrls.get(r.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--huis-accent)] underline"
                      >
                        bonnetje
                      </a>
                    </>
                  )}
                </p>
                <div className="mt-1 flex gap-3 border-t border-gray-50 pt-2">
                  <Link
                    href={`/dashboard/kosten?edit=${r.id}`}
                    className="text-xs text-gray-400 hover:text-[var(--huis-accent)]"
                  >
                    Bewerken
                  </Link>
                  <form action={deleteBuildCost.bind(null, r.id)}>
                    <button type="submit" className="text-xs text-gray-400 hover:text-red-600">
                      Verwijderen
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
