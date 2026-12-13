import { createClient } from "@/lib/supabase/server";
import { currentMonth, formatCurrency } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import BoekjeTabs from "@/components/BoekjeTabs";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import AddIncomeForm from "./AddIncomeForm";
import ExtraInkomstenList from "./ExtraInkomstenList";

export const metadata = { title: "Extra inkomsten" };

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
      <PageHeader
        icon={NAV_ICON_PATHS.extraInkomsten}
        color="success"
        title="Extra inkomsten"
        subtitle="Onregelmatige inkomsten los van je vaste inkomen — bijbaan, freelance werk, of iets anders."
      />

      <BoekjeTabs active="/dashboard/extra-inkomsten" />

      <StatGrid columns={2}>
        <StatCard label="Totaal verdiend" value={formatCurrency(totaal)} tone="positive" />
        <StatCard label="Deze maand" value={formatCurrency(dezeMaand)} />
      </StatGrid>

      <AddIncomeForm />

      <ExtraInkomstenList rows={rows} />
    </div>
  );
}
