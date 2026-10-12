import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { listAccounts } from "@/lib/accounts";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import AccountsForm from "../AccountsForm";

export const metadata = { title: "Beheer: accounts" };

export default async function BeheerAccountsPage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const accounts = await listAccounts();

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.accounts}
        color="teal"
        title="Accounts"
        subtitle="Stekkie is alleen toegankelijk op uitnodiging. Hier geef je iemand toegang."
      />
      <AccountsForm accounts={accounts} />
    </div>
  );
}
