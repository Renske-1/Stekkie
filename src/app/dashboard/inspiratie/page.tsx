import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { getInspirationImageUrl } from "./actions";
import AddInspirationForm from "./AddInspirationForm";
import InspiratieList from "./InspiratieList";

export const metadata = { title: "Inspiratie" };

export default async function InspiratiePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("inspirations")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const withUrls = await Promise.all(
    rows.map(async (r) => ({ ...r, imageUrl: await getInspirationImageUrl(r.image_path) })),
  );

  const categories = [...new Set(rows.map((r) => r.category).filter((c): c is string => !!c))].sort();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.inspiratie}
        color="plum"
        title="Inspiratie"
        subtitle="Verzamel TikTok- en Instagram-links met leuke ideeën voor het huis."
      />

      <AddInspirationForm />

      <InspiratieList rows={withUrls} />

      <datalist id="inspiratiecategorieen">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </div>
  );
}
