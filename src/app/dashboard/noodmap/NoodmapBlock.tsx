"use client";

import { createContext, useContext, useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import { formatDate } from "@/lib/format";
import { recordTitle, visibleFields, type Block, type Field } from "@/lib/noodmap";
import { deleteNoodmapItem, saveNoodmapItem } from "./actions";

export type BlockItem = { id: string; fields: Record<string, string>; unreadable: number };

// ---------------------------------------------------------------- gevoelige velden tonen of verbergen

const RevealContext = createContext<{ all: boolean; setAll: (v: boolean) => void }>({ all: false, setAll: () => {} });

export function RevealProvider({ children }: { children: React.ReactNode }) {
  const [all, setAll] = useState(false);
  return <RevealContext.Provider value={{ all, setAll }}>{children}</RevealContext.Provider>;
}

export function RevealAllButton() {
  const { all, setAll } = useContext(RevealContext);
  return (
    <button
      type="button"
      onClick={() => setAll(!all)}
      aria-pressed={all}
      className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-black/5 print:hidden"
    >
      {all ? "Gevoelige gegevens verbergen" : "Gevoelige gegevens tonen"}
    </button>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-black/5 print:hidden"
    >
      Afdrukken of opslaan als pdf
    </button>
  );
}

// ---------------------------------------------------------------- weergave

function Value({ field, value }: { field: Field; value: string }) {
  const { all } = useContext(RevealContext);
  const [shown, setShown] = useState(false);
  const type = field.type ?? "text";

  let content: React.ReactNode = value;
  if (type === "checkbox") content = "Ja";
  else if (type === "date") content = formatDate(value);
  else if (type === "phone") {
    content = (
      <a href={`tel:${value.replace(/[^0-9+]/g, "")}`} className="text-[var(--huis-accent)] underline-offset-2 hover:underline">
        {value}
      </a>
    );
  } else if (type === "email") {
    content = (
      <a href={`mailto:${value}`} className="text-[var(--huis-accent)] underline-offset-2 hover:underline">
        {value}
      </a>
    );
  }

  if (field.secret && !(all || shown)) {
    return (
      <span className="inline-flex items-center gap-2">
        <span aria-label="Verborgen" className="tracking-widest text-muted">
          ••••••
        </span>
        <button type="button" onClick={() => setShown(true)} className="text-xs text-[var(--huis-accent)] hover:underline print:hidden">
          Tonen
        </button>
      </span>
    );
  }
  return <span className="whitespace-pre-line break-words">{content}</span>;
}

function FieldList({ block, values, hideKeys = [] }: { block: Block; values: Record<string, string>; hideKeys?: string[] }) {
  const rows = visibleFields(block, values).filter((f) => values[f.key] && !hideKeys.includes(f.key));
  if (rows.length === 0) return <p className="text-sm text-muted">Verder niets ingevuld.</p>;
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
      {rows.map((f) => (
        <div key={f.key} className={f.wide || f.type === "longtext" ? "sm:col-span-2" : ""}>
          <dt className="text-xs text-muted">{f.label}</dt>
          <dd className="text-sm text-foreground">
            <Value field={f} value={values[f.key]} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------- formulier

function FieldInput({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const type = field.type ?? "text";
  const base =
    "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm transition focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25";
  const id = `nm-${field.key}`;

  if (type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
        <input type="checkbox" checked={value === "ja"} onChange={(e) => onChange(e.target.checked ? "ja" : "")} className="h-4 w-4" />
        {field.label}
      </label>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${field.wide || type === "longtext" ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-xs text-muted">
        {field.label}
        {field.secret && <span className="ml-1.5 text-[10px] text-muted/80">· versleuteld bewaard</span>}
      </label>
      {type === "longtext" ? (
        <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={2000} className={base} />
      ) : type === "select" ? (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={base}>
          <option value="">Kies…</option>
          {(field.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          type={type === "date" ? "date" : type === "email" ? "email" : type === "phone" ? "tel" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          maxLength={type === "text" ? 200 : undefined}
          autoComplete="off"
          className={base}
        />
      )}
    </div>
  );
}

function BlockForm({
  block,
  itemId,
  initial,
  onDone,
}: {
  block: Block;
  itemId: string | null;
  initial: Record<string, string>;
  onDone: () => void;
}) {
  const { showToast } = useToast();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData();
      for (const f of visibleFields(block, values)) {
        const v = values[f.key] ?? "";
        if (f.type === "checkbox") {
          if (v === "ja") formData.set(f.key, "on");
        } else {
          formData.set(f.key, v);
        }
      }
      await saveNoodmapItem(block.id, itemId, formData);
      showToast("Opgeslagen.");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid max-h-[60vh] grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
        {visibleFields(block, values).map((f) => (
          <FieldInput key={f.key} field={f} value={values[f.key] ?? ""} onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- onderdeel

export default function NoodmapBlock({
  chapterId,
  block,
  items,
  editable,
}: {
  chapterId: string;
  block: Block;
  items: BlockItem[];
  editable: boolean;
}) {
  const [dialog, setDialog] = useState<{ itemId: string | null; initial: Record<string, string> } | null>(null);
  const unreadable = items.reduce((sum, i) => sum + i.unreadable, 0);
  const firstKey = block.fields[0]?.key;

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-black/5 print:break-inside-avoid print:shadow-none">
      {(block.title || (editable && block.kind === "single")) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {block.title ? <h2 className="text-base font-semibold text-foreground">{block.title}</h2> : <span />}
          {editable && block.kind === "single" && (
            <Button
              type="button"
              variant="secondary"
              className="px-3 py-1 print:hidden"
              onClick={() => setDialog({ itemId: items[0]?.id ?? null, initial: items[0]?.fields ?? {} })}
            >
              {items[0] ? "Bewerken" : "Invullen"}
            </Button>
          )}
        </div>
      )}
      {block.intro && <p className="mb-3 text-sm text-muted">{block.intro}</p>}

      {unreadable > 0 && (
        <p className="mb-3 rounded-lg bg-yellow-500/10 p-3 text-xs text-yellow-700">
          {unreadable} gevoelig veld{unreadable === 1 ? "" : "en"} kon niet worden gelezen omdat de versleuteling niet beschikbaar is.
        </p>
      )}

      {block.kind === "single" ? (
        items[0] ? <FieldList block={block} values={items[0].fields} /> : <p className="text-sm text-muted">Nog niet ingevuld.</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">{block.emptyText ?? "Nog niets ingevuld."}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-border p-4 print:break-inside-avoid">
              <div className="mb-2 flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-foreground">{recordTitle(block, item.fields)}</h3>
                {editable && (
                  <span className="flex shrink-0 items-center gap-3 print:hidden">
                    <button
                      type="button"
                      onClick={() => setDialog({ itemId: item.id, initial: item.fields })}
                      className="text-xs text-[var(--huis-accent)] hover:underline"
                    >
                      Bewerken
                    </button>
                    <ConfirmDeleteButton action={deleteNoodmapItem.bind(null, chapterId, item.id)} confirmText="Verwijderen?" />
                  </span>
                )}
              </div>
              <FieldList block={block} values={item.fields} hideKeys={block.titleKeys} />
            </li>
          ))}
        </ul>
      )}

      {editable && block.kind === "records" && (
        <div className="mt-4 flex flex-col gap-3 print:hidden">
          {block.suggestions && (
            <div className="flex flex-wrap gap-2">
              {block.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDialog({ itemId: null, initial: firstKey ? { [firstKey]: s } : {} })}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted transition hover:border-[var(--huis-accent)] hover:text-[var(--huis-accent)]"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
          <Button type="button" className="w-fit" onClick={() => setDialog({ itemId: null, initial: {} })}>
            {block.addLabel ?? "Toevoegen"}
          </Button>
        </div>
      )}

      {editable && (
        <EditDialog
          open={dialog !== null}
          onClose={() => setDialog(null)}
          title={block.title ?? (dialog?.itemId ? "Bewerken" : (block.addLabel ?? "Toevoegen"))}
        >
          {dialog && <BlockForm key={dialog.itemId ?? "nieuw"} block={block} itemId={dialog.itemId} initial={dialog.initial} onDone={() => setDialog(null)} />}
        </EditDialog>
      )}
    </section>
  );
}
