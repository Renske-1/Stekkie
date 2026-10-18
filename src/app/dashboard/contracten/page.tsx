import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { todayISO } from "@/lib/format";
import { sortContracts, type Contract } from "@/lib/contracts";
import PageHeader from "@/components/PageHeader";
import ContractList from "./ContractList";

export const metadata = { title: "Contracten" };

export default async function ContractenPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").select("*");
  const today = todayISO();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.contracten}
        color="blue"
        title="Contracten"
        subtitle="Energie, internet, verzekeringen en abonnementen met hun einddatum en opzegtermijn. Stekkie waarschuwt je op tijd, zodat je kunt opzeggen of vergelijken."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <ContractList contracts={sortContracts((data ?? []) as Contract[], today)} today={today} />
      )}
    </div>
  );
}
