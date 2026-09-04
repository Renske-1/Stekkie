import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { addSavingsGoal } from "./actions";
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
      <div>
        <h1 className="text-2xl font-semibold">Spaardoelen</h1>
        <p className="text-sm text-muted">Maand voor maand bijhouden of je je spaardoel haalt.</p>
      </div>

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

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe maand</h2>
        <form action={addSavingsGoal} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Input label="Maand" type="month" name="month" required />
          <Input label="Doel per maand (€)" type="number" name="monthly_goal" step="0.01" min="0" required />
          <div className="sm:col-span-2">
            <Input
              label="Beginsaldo (alleen invullen bij de allereerste maand)"
              type="number"
              name="start_balance"
              step="0.01"
            />
          </div>
          <Button type="submit" className="sm:col-span-4 sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <SpaardoelenList rows={computed} />
    </div>
  );
}
