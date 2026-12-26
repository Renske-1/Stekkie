"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addUnexpectedCost, getQuickOptions } from "@/app/dashboard/huishoudboekje/actions";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import { actionErrorMessage } from "@/lib/clientErrors";
import { formatCurrency, todayISO } from "@/lib/format";
import { parseAmount, type QuickOptions, type QuickPost } from "@/lib/quickExpense";

/** Hier staat het gewone formulier al open, of vult de pagina het hele scherm. */
const HIDDEN_ON = ["/dashboard/huishoudboekje", "/dashboard/documenten"];

/** De ronde plusknop op de telefoon: bedrag, post, klaar. */
export default function QuickExpense() {
  const pathname = usePathname();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<QuickOptions | null>(null);
  const [post, setPost] = useState<QuickPost | null>(null);
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const amountRef = useRef<HTMLInputElement>(null);

  // Pas als het venster echt open is, kan het bedragveld de cursor krijgen (autoFocus is dan al voorbij).
  useEffect(() => {
    if (open) amountRef.current?.focus();
  }, [open]);

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  async function handleOpen() {
    setOpen(true);
    setError(null);
    // De posten laden terwijl je het bedrag intikt, zodat de andere pagina's er niet op hoeven te wachten.
    try {
      setOptions(await getQuickOptions());
    } catch (err) {
      setError(actionErrorMessage(err, "Je posten laden lukte niet. Sluit dit venster en probeer het opnieuw."));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (value === null) {
      setError("Vul een bedrag in, bijvoorbeeld 12,50.");
      amountRef.current?.focus();
      return;
    }
    if (!post) {
      setError("Kies waar de uitgave bij hoort.");
      return;
    }
    const formData = new FormData(e.currentTarget);
    formData.set("kind", "boekje");
    formData.set("amount", String(value));
    formData.set("category", post.category);
    formData.set("item_id", post.itemId ?? "");
    setError(null);
    setSaving(true);
    try {
      await addUnexpectedCost(formData);
      showToast(`${formatCurrency(value)} opgeslagen bij ${post.label}.`);
      setOpen(false);
      setAmount("");
      setPost(null);
      setFormKey((k) => k + 1);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const inTop = !!post && !!options?.top.some((p) => p.key === post.key);
  const all = options?.groups.flatMap((g) => g.posts) ?? [];

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Uitgave toevoegen"
        className="fixed right-5 bottom-[calc(var(--bottom-nav-space)+0.5rem)] z-20 flex h-15 w-15 items-center justify-center rounded-3xl border-4 border-[var(--color-surface-solid)] bg-[#f8b56c] text-[#12382c] shadow-[0_8px_20px_rgba(18,56,44,0.28)] transition active:scale-95 md:hidden print:hidden"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <EditDialog open={open} onClose={() => setOpen(false)} title="Nieuwe uitgave" top>
        <form key={formKey} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <label className="flex items-center gap-2 rounded-2xl bg-black/5 px-4 text-4xl font-black text-foreground focus-within:outline-2 focus-within:outline-[var(--huis-accent)]">
            <span aria-hidden="true">€</span>
            <span className="sr-only">Bedrag in euro’s</span>
            <input
              ref={amountRef}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              className="h-16 w-full min-w-0 bg-transparent !text-4xl !outline-none placeholder:text-muted/60"
            />
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-bold text-foreground">Waarvoor?</legend>
            {options ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {options.top.map((p) => {
                    const active = post?.key === p.key;
                    return (
                      <button
                        key={p.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setPost(p);
                          setError(null);
                        }}
                        className={`min-h-12 rounded-2xl border px-3 py-2 text-left text-sm leading-tight font-bold break-words ${
                          active ? "border-transparent bg-[var(--bar-active-bg)] text-[var(--bar-active-fg)] outline-2 outline-[var(--huis-accent)]" : "border-border text-foreground"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <select
                  aria-label="Een andere post"
                  value={post && !inTop ? post.key : ""}
                  onChange={(e) => setPost(all.find((p) => p.key === e.target.value) ?? null)}
                  className={`min-h-12 w-full rounded-2xl border bg-transparent px-3 font-bold ${post && !inTop ? "border-[var(--huis-accent)] text-foreground" : "border-border text-muted"}`}
                >
                  <option value="">Iets anders…</option>
                  {options.groups.map((g) => (
                    <optgroup key={g.category} label={g.category}>
                      {g.posts.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.itemId || g.posts.length === 1 ? p.label : `${p.label} (geen vaste post)`}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </>
            ) : (
              !error && <p className="py-3 text-sm text-muted">Je posten worden geladen…</p>
            )}
          </fieldset>

          <details>
            <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm text-[var(--huis-accent)] underline underline-offset-4">Andere datum of een omschrijving</summary>
            <div className="mt-2 flex flex-col gap-3">
              <Input label="Datum" type="date" name="date" defaultValue={todayISO()} />
              <Input label="Omschrijving" name="description" maxLength={200} />
            </div>
          </details>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" disabled={saving} className="min-h-12 !text-base">
            {saving ? "Bezig…" : "Opslaan"}
          </Button>
          <Link href="/dashboard/huishoudboekje" onClick={() => setOpen(false)} className="flex min-h-11 items-center self-center text-sm text-muted underline underline-offset-4">
            Liever een bonnetje scannen
          </Link>
        </form>
      </EditDialog>
    </>
  );
}
