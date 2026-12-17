"use client";

import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import Input from "@/components/ui/Input";
import { formatCurrency } from "@/lib/format";
import type { Recipe } from "@/lib/recipes";
import { addRecipe, deleteRecipe, importRecipe, saveMealPreferences, updateRecipeLabels } from "./actions";

type Row = { recipe: Recipe; cost: number | null; allergies: string[] };

const fieldClass =
  "rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25";

export default function RecipeBook({ rows, wishes, allergies, storeName }: { rows: Row[]; wishes: string[]; allergies: string[]; storeName: string }) {
  const [filter, setFilter] = useState("");
  const shown = rows.filter((r) => {
    const q = filter.trim().toLowerCase();
    return !q || r.recipe.name.toLowerCase().includes(q) || r.recipe.labels.some((l) => l.includes(q));
  });

  return (
    <div className="flex flex-col gap-6">
      <Preferences wishes={wishes} allergies={allergies} />
      <AddRecipe />

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Je recepten ({rows.length})</h2>
            {storeName && <p className="text-xs text-muted">Prijs per keer koken bij {storeName}, zonder zout, peper en olie.</p>}
          </div>
          {rows.length > 5 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Zoek op naam of label" aria-label="Recepten zoeken" className={`${fieldClass} w-48`} />}
        </div>
        {rows.length === 0 ? (
          <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">Nog geen recepten. Plak hierboven de link van een recept om te beginnen.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
            {shown.map((row) => (
              <RecipeRow key={row.recipe.id} row={row} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Preferences({ wishes, allergies }: { wishes: string[]; allergies: string[] }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await saveMealPreferences(new FormData(e.currentTarget));
      if (result.ok) showToast("Je wensen zijn bewaard.");
      else showToast(result.error, "error");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Opslaan mislukt.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Je wensen</h2>
        <p className="text-xs text-muted">Stekkie kiest eerst recepten met deze labels, en slaat recepten met je allergieën over.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label="Wat voor gerechten wil je? (labels)" name="wishes" defaultValue={wishes.join(", ")} placeholder="vega, snel, pasta" />
        <Input label="Allergieën of wat je niet eet" name="allergies" defaultValue={allergies.join(", ")} placeholder="noten, gluten, koriander" />
      </div>
      <p className="text-xs text-muted">
        Stekkie herkent onder andere noten, pinda, gluten, lactose, ei, vis, schaaldieren, soja en sesam, en zoekt andere woorden letterlijk in de ingrediënten.
        Controleer bij een echte allergie altijd zelf het recept en de verpakking.
      </p>
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}

function AddRecipe() {
  const { showToast } = useToast();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await importRecipe(link);
      if (!result.ok) {
        // Lukt inlezen niet, dan meteen het formulier om het zelf in te vullen, met de link er al in.
        setError(result.error);
        setManual(true);
        return;
      }
      setLink("");
      showToast(`"${result.name}" staat in je receptenboek.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inlezen mislukt.");
    } finally {
      setBusy(false);
    }
  }

  async function handleManual(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = e.currentTarget;
    try {
      const result = await addRecipe(new FormData(form));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      form.reset();
      setLink("");
      setManual(false);
      showToast("Het recept staat in je receptenboek.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Recept toevoegen</h2>
        <p className="text-xs text-muted">Plak de link van een recept, bijvoorbeeld van Allerhande, Leukerecepten of 24Kitchen.</p>
      </div>
      {!manual ? (
        <form onSubmit={handleImport} className="flex gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} type="url" required placeholder="https://..." aria-label="Link van het recept" className={`${fieldClass} min-w-0 flex-1`} />
          <Button type="submit" disabled={busy}>
            {busy ? "Bezig…" : "Inlezen"}
          </Button>
        </form>
      ) : (
        <form key={link} onSubmit={handleManual} className="flex flex-col gap-3">
          <Input label="Naam" name="name" required maxLength={120} placeholder="Ovenschotel van oma" />
          <label className="flex flex-col gap-1 text-xs text-muted">
            Ingrediënten (één per regel)
            <textarea name="ingredients" rows={5} required className={fieldClass} placeholder={"500 g gehakt\n1 ui\n1 blik tomatenblokjes"} />
          </label>
          <Input label="Labels" name="labels" placeholder="vlees, oven" />
          <Input label="Link (mag leeg)" name="url" defaultValue={link} placeholder="https://..." />
          <Button type="submit" disabled={busy} className="w-fit">
            {busy ? "Bezig…" : "Bewaren"}
          </Button>
        </form>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
      <button type="button" onClick={() => { setManual(!manual); setError(null); }} className="w-fit text-xs text-[var(--huis-accent)] hover:underline">
        {manual ? "Toch via een link" : "Zelf een recept invullen"}
      </button>
    </div>
  );
}

function RecipeRow({ row }: { row: Row }) {
  const { showToast } = useToast();
  const { recipe, cost, allergies } = row;
  const [open, setOpen] = useState(false);
  const [labels, setLabels] = useState(recipe.labels.join(", "));

  async function saveLabels() {
    if (labels === recipe.labels.join(", ")) return;
    try {
      await updateRecipeLabels(recipe.id, labels);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Opslaan mislukt.", "error");
    }
  }

  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-start gap-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">{recipe.name}</span>
          <span className="block text-xs text-muted">
            {recipe.labels.length > 0 ? recipe.labels.join(" · ") : "Nog geen labels"}
            {recipe.servings ? ` · ${recipe.servings} personen` : ""}
          </span>
          {allergies.length > 0 && <span className="mt-1 inline-block rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">Bevat mogelijk: {allergies.join(", ")}</span>}
        </span>
        {cost !== null && cost > 0 && <span className="shrink-0 text-sm font-medium text-foreground">{formatCurrency(cost)}</span>}
      </button>
      {open && (
        <div className="flex flex-col gap-3 rounded-lg bg-black/5 p-3">
          <ul className="list-disc pl-5 text-xs text-foreground">
            {recipe.ingredients.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <label className="flex flex-col gap-1 text-xs text-muted">
            Labels (gescheiden door komma&apos;s)
            <input value={labels} onChange={(e) => setLabels(e.target.value)} onBlur={saveLabels} className={fieldClass} placeholder="vega, snel" />
          </label>
          <div className="flex items-center justify-between gap-3">
            {recipe.url ? (
              <a href={recipe.url} target="_blank" rel="noreferrer" className="text-xs text-[var(--huis-accent)] underline">
                Recept bekijken
              </a>
            ) : (
              <span />
            )}
            <ConfirmDeleteButton action={() => deleteRecipe(recipe.id)} confirmText="Recept verwijderen?" />
          </div>
        </div>
      )}
    </li>
  );
}
