import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddBucketForm from "./AddBucketForm";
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
      <PageHeader
        icon={NAV_ICON_PATHS.spaarpotjes}
        color="success"
        title="Spaarpotjes"
        subtitle="Verdeel een deel van je spaargeld over specifieke doelen — vakantie, noodfonds, een nieuwe auto."
      />

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <p className="text-sm text-muted">Totaal in potjes</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(totaalGespaard)}</p>
      </div>

      <AddBucketForm />

      <BucketList buckets={withBalance} />
    </div>
  );
}
