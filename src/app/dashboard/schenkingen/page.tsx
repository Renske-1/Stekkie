import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { addGift } from "./actions";
import SchenkingenList from "./SchenkingenList";

export default async function SchenkingenPage() {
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
        <p className="text-sm text-muted">Bijdragen van familie voor het huis.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Waarvan ontvangen</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-donker)]">
            {formatCurrency(ontvangen)}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe schenking</h2>
        <form action={addGift} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <Input
            label="Datum"
            type="date"
            name="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            required
          />
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Select label="Status" name="status" required>
            <option value="open">Open</option>
            <option value="ontvangen">Ontvangen</option>
          </Select>
          <Input label="Geregeld door" name="arranged_by" />
          <Button type="submit" className="sm:col-span-4 sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <SchenkingenList rows={rows} />
    </div>
  );
}
