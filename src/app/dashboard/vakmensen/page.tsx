import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddContractorForm from "./AddContractorForm";
import VakmensenList from "./VakmensenList";

export const metadata = { title: "Vakmensen" };

const VAKGEBIEDEN = [
  "Aannemer",
  "Loodgieter",
  "Elektricien",
  "Schilder",
  "Stukadoor",
  "Dakdekker",
  "Tegelzetter",
  "Timmerman",
  "Tuinman",
  "Klusjesman",
];

export default async function VakmensenPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("contractors").select("*").order("name", { ascending: true });

  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.vakmensen}
        color="plum"
        title="Vakmensen"
        subtitle="Contactgegevens van aannemers en klussers die goed werk leverden — handig bij het volgende klusje."
      />

      <datalist id="vakgebieden">
        {VAKGEBIEDEN.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>

      <AddContractorForm />

      <VakmensenList rows={rows} />
    </div>
  );
}
