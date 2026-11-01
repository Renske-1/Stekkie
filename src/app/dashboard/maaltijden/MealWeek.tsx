"use client";

import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import { parseIngredients } from "@/lib/meals";
import { addIngredientsToList, saveMeal } from "./actions";

export type Meal = { date: string; meal: string; ingredients: string | null };

const dayFormat = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dayName = (date: string) => {
  const text = dayFormat.format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const shortFormat = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (date: string) => shortFormat.format(new Date(`${date}T00:00:00Z`)).replace(".", "");

export default function MealWeek({ days, meals, today, previousWeek, nextWeek }: { days: string[]; meals: Meal[]; today: string; previousWeek: string; nextWeek: string }) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byDate = new Map(meals.map((m) => [m.date, m]));
  const editingMeal = editing ? byDate.get(editing) : undefined;
  const planned = days.filter((d) => byDate.has(d));

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await saveMeal(new FormData(e.currentTarget));
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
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
        <Button type="button" variant="secondary" disabled={planned.length === 0 || adding !== null} onClick={() => handleAdd(planned, "week")}>
          {adding === "week" ? "Bezig…" : "Hele week op de lijst"}
        </Button>
      </div>

      <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
        {days.map((date) => {
          const meal = byDate.get(date);
          const items = parseIngredients(meal?.ingredients);
          return (
            <li key={date} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 ${date === today ? "bg-accent/5" : ""}`}>
              <button type="button" onClick={() => { setError(null); setEditing(date); }} className="min-w-0 flex-1 text-left">
                <span className="block text-xs text-muted">{dayName(date)}</span>
                {meal ? (
                  <>
                    <span className="block truncate text-sm font-medium text-foreground">{meal.meal}</span>
                    {items.length > 0 && <span className="block truncate text-xs text-muted">{items.join(", ")}</span>}
                  </>
                ) : (
                  <span className="block text-sm text-muted">Nog niets gepland. Tik om in te vullen.</span>
                )}
              </button>
              {meal && items.length > 0 && (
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
        {editing && (
          <form key={editing} onSubmit={handleSave} className="flex flex-col gap-4">
            <input type="hidden" name="date" value={editing} />
            <Input label="Wat eten we?" name="meal" defaultValue={editingMeal?.meal ?? ""} placeholder="Spaghetti bolognese" maxLength={120} autoFocus />
            <label className="flex flex-col gap-1 text-xs text-muted">
              Ingrediënten (gescheiden door komma&apos;s of regels)
              <textarea
                name="ingredients"
                defaultValue={editingMeal?.ingredients ?? ""}
                rows={4}
                maxLength={1000}
                placeholder="gehakt, tomatenblokjes, ui, spaghetti"
                className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25"
              />
            </label>
            <p className="text-xs text-muted">Maak de naam leeg en sla op om de dag weer leeg te maken.</p>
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
