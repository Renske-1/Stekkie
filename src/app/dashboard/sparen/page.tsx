import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import AddSavingsGoalForm from "./AddSavingsGoalForm";
import SpaardoelenList from "./SpaardoelenList";
import AddBucketForm from "./AddBucketForm";
import BucketList from "./BucketList";
import SparenTabs from "./SparenTabs";
import BufferCard from "./BufferCard";
import { averageMonthly } from "@/lib/budget";
import { bufferMonths } from "@/lib/buffer";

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
  const [{ data: goalRows }, { data: buckets }, { data: entries }, { data: budgetItems }, { data: budgetSections }] = await Promise.all([
    supabase.from("savings_goals").select("*").order("month", { ascending: true }),
    supabase.from("savings_buckets").select("*").order("created_at", { ascending: true }),
    supabase.from("savings_bucket_entries").select("*").order("date", { ascending: false }),
    supabase.from("budget_items").select("section_id, amount, frequency, months, is_estimate"),
    supabase.from("budget_sections").select("id, type, role"),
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

  // De buffer: je spaargeld tegenover wat je elke maand aan vaste lasten hebt (zonder wat je zelf spaart).
  const lastenSecties = new Set((budgetSections ?? []).filter((s) => s.type === "uitgaven" && s.role !== "sparen").map((s) => s.id as string));
  const maandelijkseLasten = (budgetItems ?? [])
    .filter((i) => !i.is_estimate && lastenSecties.has(i.section_id as string))
    .reduce((sum, i) => sum + averageMonthly({ amount: i.amount as number, frequency: i.frequency as string, months: (i.months as number[] | null) ?? null }), 0);
  const spaargeld = rows.length > 0 ? actueelSaldo : totaalGespaard;
  const buffer = bufferMonths(spaargeld, maandelijkseLasten);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.sparen}
        color="success"
        title="Sparen"
        subtitle="Je totale spaardoel maand voor maand bijhouden, en een deel daarvan verdelen over specifieke spaarpotjes."
      />

      {buffer !== null && <BufferCard months={buffer} savings={spaargeld} monthly={maandelijkseLasten} />}

      <SparenTabs
        spaardoelen={
          <div className="flex flex-col gap-8">
            {laatste && (
              <StatGrid columns={3}>
                <StatCard label="Actueel saldo" value={formatCurrency(actueelSaldo)} tone="positive" />
                <StatCard label="Verwacht saldo (bij behalen doelen)" value={formatCurrency(laatste.verwacht)} />
                <StatCard
                  label="Waarvan in Spaarpotjes"
                  value={formatCurrency(totaalInPotjes)}
                  tone="muted"
                  hint="Zie het tabblad Spaarpotjes hiernaast."
                />
              </StatGrid>
            )}

            <AddSavingsGoalForm />

            <SpaardoelenList rows={computed} />
          </div>
        }
        spaarpotjes={
          <div className="flex flex-col gap-8">
            <StatGrid columns={2}>
              <StatCard label="Totaal in potjes" value={formatCurrency(totaalGespaard)} tone="positive" />
            </StatGrid>

            <AddBucketForm />

            <BucketList buckets={withBalance} />
          </div>
        }
      />
    </div>
  );
}
