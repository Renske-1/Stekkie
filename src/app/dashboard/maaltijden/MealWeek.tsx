"use client";

import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import { formatCurrency } from "@/lib/format";
import { parseIngredients } from "@/lib/meals";
import type { GroceryProduct, MealItem } from "@/lib/groceries";
import { addIngredientsToList, recipeForMeal, saveMeal, searchGroceries, suggestWeek } from "./actions";

export type Meal = { date: string; meal: string; items: MealItem[]; cost: number };
type RecipeOption = { id: string; name: string };

const dayFormat = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dayName = (date: string) => {
  const text = dayFormat.format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const shortFormat = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (date: string) => shortFormat.format(new Date(`${date}T00:00:00Z`)).replace(".", "");

export default function MealWeek({
  days,
  meals,
  today,
  previousWeek,
  nextWeek,
  hasStore,
  recipes,
}: {
  days: string[];
  meals: Meal[];
  today: string;
  previousWeek: string;
  nextWeek: string;
  hasStore: boolean;
  recipes: RecipeOption[];
}) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  const byDate = new Map(meals.map((m) => [m.date, m]));
  const planned = days.filter((d) => byDate.has(d));

  async function handleSuggest() {
    setAdding("suggest");
    try {
      const result = await suggestWeek(days);
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      const { added } = result.value;
      showToast(added === 0 ? "Alle dagen hebben al een maaltijd." : `${added} ${added === 1 ? "maaltijd" : "maaltijden"} uit je recepten ingepland.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Voorstellen mislukt.", "error");
    } finally {
      setAdding(null);
    }
  }

  async function handleAdd(dates: string[], key: string) {
    setAdding(key);
    try {
      const { added } = await addIngredientsToList(dates);
      showToast(added === 0 ? "Alles stond al op de lijst, of er zijn geen ingrediënten ingevuld." : `${added} ${added === 1 ? "ingrediënt" : "ingrediënten"} op de boodschappenlijst gezet.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Toevoegen mislukt.", "error");
    } finally {
      setAdding(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/maaltijden?week=${previousWeek}`} aria-label="Vorige week" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
            ←
          </Link>
          <h2 className="text-lg font-semibold text-foreground">
            {short(days[0])} t/m {short(days[6])}
          </h2>
          <Link href={`/dashboard/maaltijden?week=${nextWeek}`} aria-label="Volgende week" className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5">
            →
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={planned.length === 7 || adding !== null} onClick={handleSuggest}>
            {adding === "suggest" ? "Bezig…" : "Stel deze week voor"}
          </Button>
          <Button type="button" variant="secondary" disabled={planned.length === 0 || adding !== null} onClick={() => handleAdd(planned, "week")}>
            {adding === "week" ? "Bezig…" : "Hele week op de lijst"}
          </Button>
        </div>
      </div>
      <p className="-mt-4 text-xs text-muted">
        &quot;Stel deze week voor&quot; vult de lege dagen met gerechten uit je{" "}
        <Link href="/dashboard/recepten" className="text-[var(--huis-accent)] underline">
          recepten
        </Link>
        , passend bij je wensen, allergieën en budget.
      </p>

      <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
        {days.map((date) => {
          const meal = byDate.get(date);
          return (
            <li key={date} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 ${date === today ? "bg-accent/5" : ""}`}>
              <button type="button" onClick={() => setEditing(date)} className="min-w-0 flex-1 text-left">
                <span className="block text-xs text-muted">{dayName(date)}</span>
                {meal ? (
                  <>
                    <span className="block truncate text-sm font-medium text-foreground">{meal.meal}</span>
                    {meal.items.length > 0 && <span className="block truncate text-xs text-muted">{meal.items.map((i) => i.name).join(", ")}</span>}
                  </>
                ) : (
                  <span className="block text-sm text-muted">Nog niets gepland. Tik om in te vullen.</span>
                )}
              </button>
              {meal && meal.cost > 0 && <span className="shrink-0 text-sm font-medium text-foreground">{formatCurrency(meal.cost)}</span>}
              {meal && meal.items.length > 0 && (
                <button
                  type="button"
                  disabled={adding !== null}
                  onClick={() => handleAdd([date], date)}
                  className="shrink-0 text-xs text-[var(--huis-accent)] hover:underline disabled:opacity-60"
                >
                  {adding === date ? "Bezig…" : "Op de lijst"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted">
        De ingrediënten komen op de{" "}
        <Link href="/dashboard/boodschappenlijst" className="text-[var(--huis-accent)] underline">
          boodschappenlijst
        </Link>
        . Wat er al op staat, komt niet nog een keer bij.
      </p>

      <EditDialog open={editing !== null} onClose={() => setEditing(null)} title={editing ? dayName(editing) : "Maaltijd"}>
        {editing && <MealForm key={editing} date={editing} meal={byDate.get(editing)} hasStore={hasStore} recipes={recipes} onDone={() => setEditing(null)} />}
      </EditDialog>
    </>
  );
}

/** Het formulier van één dag: de maaltijd en de ingrediënten, elk met het product en de prijs bij je supermarkt. */
function MealForm({ date, meal, hasStore, recipes, onDone }: { date: string; meal?: Meal; hasStore: boolean; recipes: RecipeOption[]; onDone: () => void }) {
  const [name, setName] = useState(meal?.meal ?? "");
  const [items, setItems] = useState<MealItem[]>(meal?.items ?? []);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [newName, setNewName] = useState("");
  const [picking, setPicking] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = items.reduce((sum, i) => sum + (i.price ?? 0) * i.qty, 0);

  function addItems() {
    const names = parseIngredients(newName).filter((n) => !items.some((i) => i.name.toLowerCase() === n.toLowerCase()));
    if (names.length > 0) setItems([...items, ...names.map((name) => ({ name, qty: 1 }))]);
    setNewName("");
  }

  const update = (index: number, change: Partial<MealItem>) => setItems(items.map((item, i) => (i === index ? { ...item, ...change } : item)));

  async function chooseRecipe(id: string) {
    if (!id) return;
    setError(null);
    setLoadingRecipe(true);
    try {
      const result = await recipeForMeal(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setName(result.value.name);
      setItems(result.value.items);
      setPicking(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Het recept kon niet worden geladen.");
    } finally {
      setLoadingRecipe(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      // Nog getypt maar niet toegevoegd: neem het toch mee.
      const extra = parseIngredients(newName).map((name) => ({ name, qty: 1 }));
      formData.set("items", JSON.stringify([...items, ...extra]));
      const result = await saveMeal(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="date" value={date} />
      {recipes.length > 0 ? (
        <label className="flex flex-col gap-1 text-xs text-muted">
          Kies uit je recepten
          <select
            defaultValue=""
            disabled={loadingRecipe}
            onChange={(e) => chooseRecipe(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
          >
            <option value="">{loadingRecipe ? "Bezig met laden…" : "Kies een recept…"}</option>
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <span>De ingrediënten worden omgerekend naar je aantal personen. Of vul hieronder zelf iets in.</span>
        </label>
      ) : (
        <p className="text-xs text-muted">
          Tip: zet recepten in je{" "}
          <Link href="/dashboard/recepten" className="text-[var(--huis-accent)] underline">
            receptenboek
          </Link>
          , dan kun je ze hier kiezen.
        </p>
      )}
      <Input label="Wat eten we?" name="meal" value={name} onChange={(e) => setName(e.target.value)} placeholder="Spaghetti bolognese" maxLength={120} autoFocus={!meal && recipes.length === 0} />

      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted">Ingrediënten</span>
        {items.length > 0 && (
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
            {items.map((item, index) => (
              <li key={`${item.name}-${index}`} className="flex flex-col gap-1 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{item.name}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label="Minder" onClick={() => update(index, { qty: Math.max(1, item.qty - 1) })} className="h-7 w-7 rounded-full border border-border text-sm">
                      −
                    </button>
                    <span className="w-5 text-center text-sm">{item.qty}</span>
                    <button type="button" aria-label="Meer" onClick={() => update(index, { qty: Math.min(20, item.qty + 1) })} className="h-7 w-7 rounded-full border border-border text-sm">
                      +
                    </button>
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm">{item.price ? formatCurrency(item.price * item.qty) : "–"}</span>
                  <button type="button" aria-label={`${item.name} weghalen`} onClick={() => setItems(items.filter((_, i) => i !== index))} className="shrink-0 px-1 text-muted hover:text-danger">
                    ×
                  </button>
                </div>
                {hasStore && (
                  <button type="button" onClick={() => setPicking(picking === index ? null : index)} className="w-fit text-left text-xs text-muted hover:text-[var(--huis-accent)]">
                    {item.product ? `${item.product}${item.size ? ` (${item.size})` : ""}` : "Stekkie kiest een product bij het opslaan"} ·{" "}
                    <span className="text-[var(--huis-accent)]">ander product</span>
                  </button>
                )}
                {picking === index && (
                  <ProductPicker
                    initial={item.name}
                    onPick={(p) => {
                      update(index, { product: p.name, link: p.link, price: p.price, size: p.size });
                      setPicking(null);
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addItems();
              }
            }}
            placeholder="Ingrediënt, bijv. gehakt"
            aria-label="Ingrediënt toevoegen"
            className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
          />
          <Button type="button" variant="secondary" onClick={addItems}>
            Toevoegen
          </Button>
        </div>
        {items.length > 0 && (
          <p className="text-right text-sm font-medium text-foreground">Samen {formatCurrency(total)}</p>
        )}
        {!hasStore && <p className="text-xs text-muted">Kies bovenaan de pagina je supermarkt, dan zoekt Stekkie de prijzen erbij.</p>}
      </div>

      <p className="text-xs text-muted">Maak de naam leeg en sla op om de dag weer leeg te maken.</p>
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}

/** Zoeken in de producten van je supermarkt, om zelf het product bij een ingrediënt te kiezen. */
function ProductPicker({ initial, onPick }: { initial: string; onPick: (p: GroceryProduct) => void }) {
  const [query, setQuery] = useState(initial);
  const [results, setResults] = useState<GroceryProduct[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setBusy(true);
    setError(null);
    try {
      const result = await searchGroceries(query);
      if (result.ok) setResults(result.value);
      else setError(result.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Zoeken mislukt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-1 flex flex-col gap-2 rounded-lg bg-black/5 p-2">
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          aria-label="Product zoeken"
          className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 py-1 text-sm"
        />
        <Button type="button" variant="secondary" onClick={search} disabled={busy}>
          {busy ? "…" : "Zoek"}
        </Button>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      {results && results.length === 0 && <p className="text-xs text-muted">Niets gevonden. Probeer een ander woord.</p>}
      {results && results.length > 0 && (
        <ul className="flex flex-col">
          {results.map((p) => (
            <li key={p.link}>
              <button type="button" onClick={() => onPick(p)} className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-black/5">
                <span className="min-w-0 flex-1">
                  {p.name}
                  {p.size && <span className="text-muted"> · {p.size}</span>}
                </span>
                <span className="shrink-0 font-medium">{formatCurrency(p.price)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
