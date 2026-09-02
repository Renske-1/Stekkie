import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { getReceiptUrl } from "./actions";
import AankopenBoard from "./AankopenBoard";
import AddPurchaseForm from "./AddPurchaseForm";

export default async function AankopenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const [{ data: purchases }, { data: tasks }] = await Promise.all([
    supabase.from("purchases").select("*").order("created_at", { ascending: true }),
    supabase
      .from("planning_tasks")
      .select("id, name, status")
      .order("start_date", { ascending: true, nullsFirst: false }),
  ]);

  const rows = purchases ?? [];
  const planningTasks = tasks ?? [];

  const receiptUrls: Record<string, string> = {};
  for (const r of rows) {
    if (r.receipt_path) {
      const url = await getReceiptUrl(r.receipt_path);
      if (url) receiptUrls[r.id] = url;
    }
  }

  const totaalNu = rows.reduce((sum, r) => sum + Number(r.amount_now), 0);
  const totaalLater = rows.reduce((sum, r) => sum + Number(r.amount_later), 0);
  const totaalBetaald = rows.reduce((sum, r) => sum + Number(r.paid_amount), 0);
  const totaalOpenstaand = totaalNu - totaalBetaald;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Aankopen</h1>
        <p className="text-sm text-gray-500">Inrichting per verdieping en kamer.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Nu</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalNu)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Al betaald</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaalBetaald)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Nog te betalen</p>
          <p className="mt-1 text-2xl font-semibold text-red-600">
            {formatCurrency(totaalOpenstaand)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Later</p>
          <p className="mt-1 text-2xl font-semibold text-gray-500">{formatCurrency(totaalLater)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-gray-700">Nieuwe aankoop</h2>
        <AddPurchaseForm planningTasks={planningTasks} />
      </div>

      <AankopenBoard
        rows={rows}
        editId={editId ?? null}
        planningTasks={planningTasks}
        receiptUrls={receiptUrls}
      />
    </div>
  );
}
