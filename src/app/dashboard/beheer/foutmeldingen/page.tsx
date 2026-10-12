import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { BEHEER_ICON_PATHS } from "../icons";
import BeheerSubpageHeader from "../BeheerSubpageHeader";
import ErrorLogPanel, { type ErrorLogRow } from "../ErrorLogPanel";

export const metadata = { title: "Beheer: foutmeldingen" };

export default async function BeheerFoutmeldingenPage() {
  if (!(await isAdmin())) redirect("/dashboard/beheer");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("error_log")
    .select("id, created_at, source, path, message")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="flex flex-col gap-8">
      <BeheerSubpageHeader
        icon={BEHEER_ICON_PATHS.foutmeldingen}
        color="accent"
        title="Foutmeldingen"
        subtitle="Wat er in de app misging, zodat je het niet hoeft te horen van een gebruiker."
      />
      <ErrorLogPanel rows={(data ?? []) as ErrorLogRow[]} tableMissing={Boolean(error)} />
    </div>
  );
}
