"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { safeHttpUrl } from "@/lib/safeUrl";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import { deleteInspiration, updateInspiration } from "./actions";

/** Voegt https:// toe als dat ontbreekt — anders plakken mensen vaak een link zonder schema. */
function normalizeUrl(url: string) {
  const trimmed = url.trim();
  return trimmed && !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
}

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

type Inspiration = {
  id: string;
  url: string;
  platform: string;
  category: string | null;
  note: string | null;
  image_path: string | null;
  imageUrl: string | null;
};

export default function InspiratieList({ rows }: { rows: Inspiration[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingRow = rows.find((r) => r.id === editingId) ?? null;

  const byCategory = new Map<string, Inspiration[]>();
  for (const r of rows) {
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

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      formData.set("url", normalizeUrl(String(formData.get("url") ?? "")));
      await updateInspiration(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (rows.length === 0) {
    return <p className="text-sm text-muted">Nog geen inspiratie opgeslagen.</p>;
  }

  return (
    <>
      {groups.map(([category, items]) => (
        <div key={category || "__none__"} className="flex flex-col gap-3">
          <h3 className="px-1 text-sm font-medium text-foreground">
            {category || "Zonder categorie"} <span className="text-muted">({items.length})</span>
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((r) => (
              <div key={r.id} className="overflow-hidden rounded-xl bg-surface shadow-sm">
                <a href={safeHttpUrl(r.url) ?? undefined} target="_blank" rel="noreferrer" className="block h-40 w-full bg-black/5">
                  {r.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.imageUrl} alt={r.note ?? "Idee"} className="h-40 w-full object-cover" />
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
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      PLATFORM_STYLE[r.platform] ?? PLATFORM_STYLE.anders
                    }`}
                  >
                    {PLATFORM_LABEL[r.platform] ?? "Anders"}
                  </span>
                  {r.note && <p className="mt-2 text-sm text-foreground">{r.note}</p>}
                  <div className="mt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setEditingId(r.id);
                      }}
                      className="text-xs text-muted hover:text-[var(--huis-accent)]"
                    >
                      Bewerken
                    </button>
                    <ConfirmDeleteButton action={deleteInspiration.bind(null, r.id, r.image_path)} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <EditDialog open={editingRow !== null} onClose={() => setEditingId(null)} title="Idee bewerken">
        {editingRow && (
          <form onSubmit={(e) => handleEditSubmit(editingRow.id, e)} className="flex flex-col gap-4">
            <Input label="Link (TikTok / Instagram)" type="text" inputMode="url" name="url" defaultValue={editingRow.url} required />
            <Select label="Platform" name="platform" defaultValue={editingRow.platform}>
              <option value="tiktok">TikTok</option>
              <option value="instagram">Instagram</option>
              <option value="anders">Anders</option>
            </Select>
            <Input
              label="Categorie (optioneel)"
              list="inspiratiecategorieen"
              name="category"
              defaultValue={editingRow.category ?? ""}
            />
            <Input label="Notitie (optioneel)" name="note" defaultValue={editingRow.note ?? ""} />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
