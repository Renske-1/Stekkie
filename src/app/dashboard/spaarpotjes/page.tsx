import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { addBucket } from "./actions";
import BucketList from "./BucketList";

export default async function SpaarpotjesPage() {
  const supabase = await createClient();
  const [{ data: buckets }, { data: entries }] = await Promise.all([
    supabase.from("savings_buckets").select("*").order("created_at", { ascending: true }),
    supabase.from("savings_bucket_entries").select("*").order("date", { ascending: false }),
  ]);

  const bucketRows = buckets ?? [];
  const entryRows = entries ?? [];

  const withBalance = bucketRows.map((b) => {
    const bucketEntries = entryRows.filter((e) => e.bucket_id === b.id);
    return {
      ...b,
      balance: bucketEntries.reduce((sum, e) => sum + Number(e.amount), 0),
      entries: bucketEntries,
    };
  });

  const totaalGespaard = withBalance.reduce((sum, b) => sum + b.balance, 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Spaarpotjes</h1>
        <p className="text-sm text-muted">
          Zet geld opzij voor specifieke dingen — vakantie, noodfonds, een nieuwe auto.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <p className="text-sm text-muted">Totaal in potjes</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(totaalGespaard)}</p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuw spaarpotje</h2>
        <form action={addBucket} className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
          <Input label="Naam" name="name" required />
          <Input label="Doelbedrag (optioneel)" type="number" name="target_amount" step="0.01" min="0" />
          <Input label="Notitie (optioneel)" name="note" />
          <Button type="submit" className="sm:col-span-3 sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <BucketList buckets={withBalance} />
    </div>
  );
}
