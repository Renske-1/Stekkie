import { createClient } from "@/lib/supabase/server";
import { getInspirationImageUrl } from "./actions";
import AddInspirationForm from "./AddInspirationForm";
import InspiratieList from "./InspiratieList";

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
      <div>
        <h1 className="text-2xl font-semibold">Inspiratie</h1>
        <p className="text-sm text-muted">
          Verzamel TikTok- en Instagram-links met leuke ideeën voor het huis.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Nieuwe inspiratie</h2>
        <AddInspirationForm />
      </div>

      <InspiratieList rows={withUrls} />

      <datalist id="inspiratiecategorieen">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </div>
  );
}
