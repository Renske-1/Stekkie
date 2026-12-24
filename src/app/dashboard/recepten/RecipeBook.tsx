"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import Input from "@/components/ui/Input";
import { formatCurrency } from "@/lib/format";
import { scaleIngredient, type Recipe } from "@/lib/recipes";
import { addRecipe, deleteRecipe, importRecipe, saveMealPreferences, updateRecipeLabels, updateRecipeServings } from "./actions";

type Row = { recipe: Recipe; cost: number | null; allergies: string[] };

const fieldClass =
  "rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25";

export default function RecipeBook({
  rows,
  wishes,
  allergies,
  people,
  storeName,
}: {
  rows: Row[];
  wishes: string[];
  allergies: string[];
  people: number | null;
  storeName: string;
}) {
  const [filter, setFilter] = useState("");
  const shown = rows.filter((r) => {
    const q = filter.trim().toLowerCase();
    return !q || r.recipe.name.toLowerCase().includes(q) || r.recipe.labels.some((l) => l.includes(q));
  });

  return (
    <div className="flex flex-col gap-6">
      <Preferences wishes={wishes} allergies={allergies} people={people} />
      <AddRecipe />

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Je recepten ({rows.length})</h2>
            {storeName && (
              <p className="text-xs text-muted">
                Prijs per keer koken bij {storeName}
                {people ? ` voor ${people} ${people === 1 ? "persoon" : "personen"}` : ""}: steeds de kleinste verpakking die genoeg is, zonder zout, peper en olie.
              </p>
            )}
          </div>
          {rows.length > 5 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Zoek op naam of label" aria-label="Recepten zoeken" className={`${fieldClass} w-48`} />}
        </div>
        {rows.length === 0 ? (
          <EmptyState scene="pan" title="Nog geen recepten">Plak hierboven de link van een recept om te beginnen.</EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
            {shown.map((row) => (
              <RecipeRow key={row.recipe.id} row={row} people={people} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Preferences({ wishes, allergies, people }: { wishes: string[]; allergies: string[]; people: number | null }) {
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
      showToast(actionErrorMessage(err, "Opslaan mislukt."), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Je wensen</h2>
        <p className="text-xs text-muted">
          Stekkie rekent recepten om naar het aantal personen, kiest eerst recepten met je labels, en slaat recepten met je allergieën over.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr_1fr]">
        <Input label="Met hoeveel personen eet je?" name="people" type="number" min={1} max={20} inputMode="numeric" defaultValue={people ?? ""} placeholder="bijv. 2" />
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
      setError(actionErrorMessage(err, "Inlezen mislukt."));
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
      setError(actionErrorMessage(err, "Opslaan mislukt."));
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
          <div className="grid grid-cols-[8rem_1fr] gap-3">
            <Input label="Voor personen" name="servings" type="number" min={1} max={50} inputMode="numeric" placeholder="4" />
            <Input label="Labels" name="labels" placeholder="vlees, oven" />
          </div>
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

function RecipeRow({ row, people }: { row: Row; people: number | null }) {
  const { showToast } = useToast();
  const { recipe, cost, allergies } = row;
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(people ?? recipe.servings ?? 2);
  const factor = recipe.servings ? count / recipe.servings : 1;

  async function saveServings(value: string) {
    const n = Number(value);
    if (!value || n === recipe.servings) return;
    const result = await updateRecipeServings(recipe.id, n);
    if (!result.ok) showToast(result.error, "error");
  }
  const [labels, setLabels] = useState(recipe.labels.join(", "));

  async function saveLabels() {
    if (labels === recipe.labels.join(", ")) return;
    try {
      await updateRecipeLabels(recipe.id, labels);
    } catch (err) {
      showToast(actionErrorMessage(err, "Opslaan mislukt."), "error");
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
          {recipe.servings ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>Personen</span>
              <button type="button" onClick={() => setCount(Math.max(1, count - 1))} aria-label="Eén persoon minder" className="h-8 w-8 rounded-full border border-border bg-surface text-base text-foreground">
                −
              </button>
              <span className="w-6 text-center text-sm font-semibold text-foreground" aria-live="polite">
                {count}
              </span>
              <button type="button" onClick={() => setCount(Math.min(20, count + 1))} aria-label="Eén persoon meer" className="h-8 w-8 rounded-full border border-border bg-surface text-base text-foreground">
                +
              </button>
              {count !== recipe.servings && <span>(het recept is voor {recipe.servings})</span>}
            </div>
          ) : (
            <label className="flex flex-wrap items-center gap-2 text-xs text-muted">
              Voor hoeveel personen is dit recept?
              <input type="number" min={1} max={50} inputMode="numeric" onBlur={(e) => saveServings(e.target.value)} className={`${fieldClass} w-20`} placeholder="4" />
              <span>Dan kan Stekkie het omrekenen.</span>
            </label>
          )}
          <ul className="list-disc pl-5 text-xs text-foreground">
            {recipe.ingredients.map((line, i) => (
              <li key={i}>{scaleIngredient(line, factor)}</li>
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
