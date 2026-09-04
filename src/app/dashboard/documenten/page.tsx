import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { deleteDocument, getDocumentUrl, updateDocument } from "./actions";
import UploadForm from "./UploadForm";

export default async function DocumentenPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit: editId } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = data ?? [];
  const withUrls = await Promise.all(
    rows.map(async (d) => ({ ...d, url: await getDocumentUrl(d.storage_path) })),
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Documenten</h1>
        <p className="text-sm text-muted">
          Contracten, garanties, offertes en andere nuttige bestanden op één plek.
        </p>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-medium text-foreground">Bestand uploaden</h2>
        <UploadForm />
      </div>

      <div className="rounded-xl bg-surface shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-5 py-3 font-medium">Bestand</th>
              <th className="px-5 py-3 font-medium">Toegevoegd op</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {withUrls.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-6 text-center text-muted">
                  Nog geen documenten geüpload.
                </td>
              </tr>
            )}
            {withUrls.map((d) =>
              d.id === editId ? (
                <tr key={d.id} className="border-b border-border bg-black/5 last:border-0">
                  <td colSpan={3} className="px-5 py-3">
                    <form
                      action={updateDocument.bind(null, d.id)}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center"
                    >
                      <input
                        name="name"
                        defaultValue={d.name}
                        required
                        className="flex-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
                        >
                          Opslaan
                        </button>
                        <Link
                          href="/dashboard/documenten"
                          className="rounded-lg border border-border bg-surface px-4 py-1.5 text-sm text-muted hover:bg-black/5"
                        >
                          Annuleren
                        </Link>
                      </div>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={d.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <a
                      href={d.url ?? "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--huis-accent)] underline"
                    >
                      {d.name}
                    </a>
                  </td>
                  <td className="px-5 py-3 text-muted">{formatDate(d.created_at)}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/dashboard/documenten?edit=${d.id}`}
                      className="mr-3 text-xs text-muted hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </Link>
                    <form action={deleteDocument.bind(null, d.id, d.storage_path)} className="inline">
                      <button type="submit" className="text-xs text-muted hover:text-danger">
                        Verwijderen
                      </button>
                    </form>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
