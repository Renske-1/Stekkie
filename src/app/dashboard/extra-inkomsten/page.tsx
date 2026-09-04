import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { addIncome } from "./actions";
import ExtraInkomstenList from "./ExtraInkomstenList";

export default async function ExtraInkomstenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("extra_income")
    .select("*")
    .order("week_start", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const deMaand = currentMonth();
  const dezeMaand = rows
    .filter((r) => r.week_start.slice(0, 7) === deMaand)
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Extra inkomsten</h1>
        <p className="text-sm text-muted">
          Bijverdiensten bijhouden — bijbaan, freelance werk, of iets anders.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal verdiend</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">{formatCurrency(totaal)}</p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Deze maand</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">{formatCurrency(dezeMaand)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Inkomsten invullen</h2>
        <form action={addIncome} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Input
            label="Week van"
            type="date"
            name="week_start"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Input label="Uren (optioneel)" type="number" name="hours" step="0.25" min="0" />
          <Input label="Notitie (optioneel)" name="note" />
          <Button type="submit" className="sm:col-span-4 sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <ExtraInkomstenList rows={rows} />
    </div>
  );
}
