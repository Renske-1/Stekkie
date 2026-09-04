import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { addOneTimeCost } from "./actions";
import EenmaligeKostenList from "./EenmaligeKostenList";

export default async function EenmaligeKostenPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("one_time_costs")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const totaal = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const openstaand = rows
    .filter((r) => r.status === "open")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Eenmalige kosten</h1>
        <p className="text-sm text-muted">
          Notaris, NHG en andere eenmalige kosten rond de aankoop van het huis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Totaal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaal)}
          </p>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
          <p className="text-sm text-muted">Nog open</p>
          <p className="mt-1 text-2xl font-semibold text-yellow-600">{formatCurrency(openstaand)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe post</h2>
        <form action={addOneTimeCost} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
          <div className="sm:col-span-2">
            <Input label="Omschrijving" name="description" required />
          </div>
          <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" required />
          <Select label="Status" name="status" required>
            <option value="open">Open</option>
            <option value="betaald">Betaald</option>
          </Select>
          <div className="sm:col-span-3">
            <Input label="Betaald door" name="paid_by" />
          </div>
          <Button type="submit" className="sm:w-fit">
            Toevoegen
          </Button>
        </form>
      </div>

      <EenmaligeKostenList rows={rows} />
    </div>
  );
}
