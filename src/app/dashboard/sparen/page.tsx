import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddSavingsGoalForm from "./AddSavingsGoalForm";
import SpaardoelenList from "./SpaardoelenList";
import AddBucketForm from "./AddBucketForm";
import BucketList from "./BucketList";
import SparenTabs from "./SparenTabs";

export const metadata = { title: "Sparen" };

type SavingsGoal = {
  id: string;
  month: string;
  start_balance: number | null;
  monthly_goal: number;
  end_balance: number | null;
};

export default async function SparenPage() {
  const supabase = await createClient();
  const [{ data: goalRows }, { data: buckets }, { data: entries }] = await Promise.all([
    supabase.from("savings_goals").select("*").order("month", { ascending: true }),
    supabase.from("savings_buckets").select("*").order("created_at", { ascending: true }),
    supabase.from("savings_bucket_entries").select("*").order("date", { ascending: false }),
  ]);

  // Spaardoelen: cumulatieve begin-/verwacht-/gespaard-berekening per maand.
  const rows = (goalRows ?? []) as SavingsGoal[];
  const entryRows = entries ?? [];
  const totaalInPotjes = entryRows.reduce((sum, e) => sum + Number(e.amount), 0);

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

  // Spaarpotjes: saldo per potje op basis van de mutaties.
  const bucketRows = buckets ?? [];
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
        icon={NAV_ICON_PATHS.sparen}
        color="success"
        title="Sparen"
        subtitle="Je totale spaardoel maand voor maand bijhouden, en een deel daarvan verdelen over specifieke spaarpotjes."
      />

      <SparenTabs
        spaardoelen={
          <div className="flex flex-col gap-8">
            {laatste && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <div className="rounded-xl bg-surface p-5 shadow-sm">
                  <p className="text-sm text-muted">Waarvan in Spaarpotjes</p>
                  <p className="mt-1 text-2xl font-semibold text-muted">{formatCurrency(totaalInPotjes)}</p>
                  <p className="mt-1 text-xs text-muted">Zie het tabblad Spaarpotjes hiernaast.</p>
                </div>
              </div>
            )}

            <AddSavingsGoalForm />

            <SpaardoelenList rows={computed} />
          </div>
        }
        spaarpotjes={
          <div className="flex flex-col gap-8">
            <div className="rounded-xl bg-surface p-5 shadow-sm">
              <p className="text-sm text-muted">Totaal in potjes</p>
              <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
                {formatCurrency(totaalGespaard)}
              </p>
            </div>

            <AddBucketForm />

            <BucketList buckets={withBalance} />
          </div>
        }
      />
    </div>
  );
}
