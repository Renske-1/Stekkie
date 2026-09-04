import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { deleteInspiration, getInspirationImageUrl, updateInspiration } from "./actions";
import AddInspirationForm from "./AddInspirationForm";

const PLATFORM_LABEL: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  anders: "Anders",
};

const PLATFORM_STYLE: Record<string, string> = {
  tiktok: "bg-black text-white",
  instagram: "bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-white",
  anders: "bg-black/10 text-muted",
};

export default async function InspiratiePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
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

  const byCategory = new Map<string, typeof withUrls>();
  for (const r of withUrls) {
    const key = r.category ?? "";
    const list = byCategory.get(key) ?? [];
    list.push(r);
    byCategory.set(key, list);
  }
  const groups = [...byCategory.entries()].sort(([a], [b]) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });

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

      {withUrls.length === 0 ? (
        <p className="text-sm text-muted">Nog geen inspiratie opgeslagen.</p>
      ) : (
        groups.map(([category, items]) => (
          <div key={category || "__none__"} className="flex flex-col gap-3">
            <h3 className="px-1 text-sm font-medium text-foreground">
              {category || "Zonder categorie"} <span className="text-muted">({items.length})</span>
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((r) => (
                <div key={r.id} className="overflow-hidden rounded-xl bg-surface shadow-sm">
                  <a href={r.url} target="_blank" rel="noreferrer" className="block h-40 w-full bg-black/5">
                    {r.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.imageUrl} alt={r.note ?? "Inspiratie"} className="h-40 w-full object-cover" />
                    ) : (
                      <div className="flex h-40 w-full flex-col items-center justify-center gap-2 text-muted">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M14 3v10.55a4 4 0 1 0 2 3.45V7h3V3z" strokeLinejoin="round" />
                        </svg>
                        <span className="text-xs">Open link</span>
                      </div>
                    )}
                  </a>
                  <div className="p-3">
                    {r.id === editId ? (
                      <form action={updateInspiration.bind(null, r.id)} className="flex flex-col gap-2">
                        <input
                          type="url"
                          name="url"
                          defaultValue={r.url}
                          required
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        />
                        <select
                          name="platform"
                          defaultValue={r.platform}
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        >
                          <option value="tiktok">TikTok</option>
                          <option value="instagram">Instagram</option>
                          <option value="anders">Anders</option>
                        </select>
                        <input
                          list="inspiratiecategorieen"
                          name="category"
                          defaultValue={r.category ?? ""}
                          placeholder="Categorie (optioneel)"
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        />
                        <input
                          name="note"
                          defaultValue={r.note ?? ""}
                          placeholder="Notitie"
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className="rounded-lg bg-[var(--huis-accent)] px-2 py-1 text-xs font-medium text-white hover:opacity-90"
                          >
                            Opslaan
                          </button>
                          <Link
                            href="/dashboard/inspiratie"
                            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-muted hover:bg-black/5"
                          >
                            Annuleren
                          </Link>
                        </div>
                      </form>
                    ) : (
                      <>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            PLATFORM_STYLE[r.platform] ?? PLATFORM_STYLE.anders
                          }`}
                        >
                          {PLATFORM_LABEL[r.platform] ?? "Anders"}
                        </span>
                        {r.note && <p className="mt-2 text-sm text-foreground">{r.note}</p>}
                        <div className="mt-2 flex gap-3">
                          <Link
                            href={`/dashboard/inspiratie?edit=${r.id}`}
                            className="text-xs text-muted hover:text-[var(--huis-accent)]"
                          >
                            Bewerken
                          </Link>
                          <form action={deleteInspiration.bind(null, r.id, r.image_path)}>
                            <button type="submit" className="text-xs text-muted hover:text-danger">
                              Verwijderen
                            </button>
                          </form>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      <datalist id="inspiratiecategorieen">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </div>
  );
}
