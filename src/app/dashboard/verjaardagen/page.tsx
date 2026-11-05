import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { upcomingBirthdays, type Birthday } from "@/lib/birthdays";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import BirthdayList from "./BirthdayList";

export const metadata = { title: "Verjaardagen" };

export default async function VerjaardagenPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("birthdays").select("id, name, month, day, birth_year, gift_budget, gift_idea");
  const list = upcomingBirthdays(((data ?? []) as Birthday[]).map((b) => ({ ...b, gift_budget: b.gift_budget === null ? null : Number(b.gift_budget) })), todayISO());

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.verjaardagen}
        color="plum"
        title="Verjaardagen"
        subtitle="Wie wanneer jarig is, met een cadeaubudget en een idee. Stekkie herinnert je twee weken van tevoren en op de dag zelf."
      />
      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Deze pagina is nog niet ingeschakeld: de database mist nog een onderdeel.</p>
      ) : (
        <BirthdayList birthdays={list} />
      )}
    </div>
  );
}
