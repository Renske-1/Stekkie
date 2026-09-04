import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { deletePhoto, getPhotoUrl, updatePhoto } from "./actions";
import UploadForm from "./UploadForm";

function isPdf(path: string) {
  return path.toLowerCase().endsWith(".pdf");
}

function fileName(path: string) {
  return path.split("/").pop()?.replace(/^\d+-/, "") ?? path;
}

export default async function FotosPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("photos")
    .select("*")
    .order("taken_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const photosWithUrls = await Promise.all(
    rows.map(async (p) => ({ ...p, url: await getPhotoUrl(p.storage_path) })),
  );

  const folders = [...new Set(rows.map((p) => p.folder).filter((f): f is string => !!f))].sort();

  const byFolder = new Map<string, typeof photosWithUrls>();
  for (const p of photosWithUrls) {
    const key = p.folder ?? "";
    const list = byFolder.get(key) ?? [];
    list.push(p);
    byFolder.set(key, list);
  }
  const groups = [...byFolder.entries()].sort(([a], [b]) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Bouwfoto&apos;s</h1>
        <p className="text-sm text-muted">
          Album met foto&apos;s en pdf&apos;s (bijv. tekeningen) van de bouw en verbouwing.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Foto&apos;s uploaden</h2>
        <UploadForm />
      </div>

      {photosWithUrls.length === 0 ? (
        <p className="text-sm text-muted">Nog geen foto&apos;s geüpload.</p>
      ) : (
        groups.map(([folder, items]) => (
          <div key={folder || "__none__"} className="flex flex-col gap-3">
            <h3 className="px-1 text-sm font-medium text-foreground">
              {folder || "Zonder map"} <span className="text-muted">({items.length})</span>
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-xl bg-surface shadow-sm">
                  {p.url && isPdf(p.storage_path) ? (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-40 w-full flex-col items-center justify-center gap-2 bg-black/5 text-muted hover:bg-black/10"
                    >
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M6 2h9l5 5v15H6z" strokeLinejoin="round" />
                        <path d="M15 2v5h5" strokeLinejoin="round" />
                      </svg>
                      <span className="max-w-[90%] truncate px-2 text-xs">{fileName(p.storage_path)}</span>
                    </a>
                  ) : (
                    p.url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.url} alt={p.caption ?? "Bouwfoto"} className="h-40 w-full object-cover" />
                    )
                  )}
                  <div className="p-3">
                    {p.id === editId ? (
                      <form action={updatePhoto.bind(null, p.id)} className="flex flex-col gap-2">
                        <input
                          list="fotomappen"
                          name="folder"
                          defaultValue={p.folder ?? ""}
                          placeholder="Map (optioneel)"
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        />
                        <input
                          type="date"
                          name="taken_on"
                          defaultValue={p.taken_on ?? ""}
                          className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
                        />
                        <input
                          name="caption"
                          defaultValue={p.caption ?? ""}
                          placeholder="Bijschrift"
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
                            href="/dashboard/fotos"
                            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-muted hover:bg-black/5"
                          >
                            Annuleren
                          </Link>
                        </div>
                      </form>
                    ) : (
                      <>
                        {p.taken_on && <p className="text-xs text-muted">{formatDate(p.taken_on)}</p>}
                        {p.caption && <p className="text-sm text-foreground">{p.caption}</p>}
                        <div className="mt-1 flex gap-3">
                          <Link
                            href={`/dashboard/fotos?edit=${p.id}`}
                            className="text-xs text-muted hover:text-[var(--huis-accent)]"
                          >
                            Bewerken
                          </Link>
                          <form action={deletePhoto.bind(null, p.id, p.storage_path)}>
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

      <datalist id="fotomappen">
        {folders.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </div>
  );
}
