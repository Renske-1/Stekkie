import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddSavingsGoalForm from "./AddSavingsGoalForm";
import SpaardoelenList from "./SpaardoelenList";

type SavingsGoal = {
  id: string;
  month: string;
  start_balance: number | null;
  monthly_goal: number;
  end_balance: number | null;
};

export default async function SpaardoelenPage() {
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
      <PageHeader icon={NAV_ICON_PATHS.spaardoelen} color="blue" title="Spaardoelen" subtitle="Maand voor maand bijhouden of je je spaardoel haalt." />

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

      <AddSavingsGoalForm />

      <SpaardoelenList rows={computed} />
    </div>
  );
}
