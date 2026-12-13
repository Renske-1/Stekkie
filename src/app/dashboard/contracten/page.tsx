import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { todayISO } from "@/lib/format";
import { sortContracts, type Contract } from "@/lib/contracts";
import PageHeader from "@/components/PageHeader";
import ContractList from "./ContractList";
import { getReceiptUrls } from "../huishoudboekje/actions";

export const metadata = { title: "Contracten" };

export default async function ContractenPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").select("*");
  const today = todayISO();
  const contracts = sortContracts((data ?? []) as Contract[], today);
  const receiptUrls = await getReceiptUrls(contracts.flatMap((c) => (c.receipt_path ? [c.receipt_path] : [])));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.contracten}
        color="blue"
        title="Contracten & garanties"
        subtitle="Energie, internet, verzekeringen en abonnementen met hun einddatum en opzegtermijn, en de garantie van wat je koopt. Stekkie waarschuwt je op tijd, zodat je kunt opzeggen of vergelijken, of een gebrek kunt melden."
      />
      <p className="-mt-5 text-sm text-muted">
        Zie ook{" "}
        <Link href="/dashboard/documenten" className="text-[var(--huis-accent)] hover:underline">
          Documenten
        </Link>{" "}
        voor offertes, facturen en handleidingen.
      </p>
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <ContractList contracts={contracts} today={today} receiptUrls={receiptUrls} />
      )}
    </div>
  );
}
