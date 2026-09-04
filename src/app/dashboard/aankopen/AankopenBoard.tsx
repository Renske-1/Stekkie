"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { formatCurrency } from "@/lib/format";
import { uploadFile } from "@/lib/supabase/upload";
import { deletePurchase, updatePurchase } from "./actions";

const CATEGORIEEN = ["Algemeen", "Electronica", "Meubilair", "Accessoires", "Tuin", "Meerwerk"];

type Purchase = {
  id: string;
  floor: string | null;
  room: string | null;
  category: string;
  item: string;
  amount_now: number;
  amount_later: number;
  paid_amount: number;
  receipt_path: string | null;
  planning_task_id: string | null;
};

type PlanningTask = { id: string; name: string; status: string };

export default function AankopenBoard({
  rows,
  editId,
  planningTasks,
  receiptUrls,
}: {
  rows: Purchase[];
  editId: string | null;
  planningTasks: PlanningTask[];
  receiptUrls: Record<string, string>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [filter, setFilter] = useState<"alles" | "nu" | "later">("alles");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEditError(null);
    setSavingEdit(true);
    try {
      const formData = new FormData(e.currentTarget);
      const receipt = formData.get("receipt");
      if (receipt instanceof File && receipt.size > 0) {
        const path = await uploadFile("documenten", "aankopen", receipt);
        formData.set("receipt_path", path);
      }
      formData.delete("receipt");
      await updatePurchase(id, formData);
      router.push("/dashboard/aankopen");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Opslaan mislukt.");
      setSavingEdit(false);
    }
  }

  const taskById = new Map(planningTasks.map((t) => [t.id, t]));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q) {
        const haystack = `${r.item} ${r.floor ?? ""} ${r.room ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (filter === "nu" && !(Number(r.amount_now) > 0)) return false;
      if (filter === "later" && !(Number(r.amount_later) > 0)) return false;
      return true;
    });
  }, [rows, search, filter]);

  const byCategory = new Map<string, Purchase[]>();
  for (const row of filtered) {
    const list = byCategory.get(row.category) ?? [];
    list.push(row);
    byCategory.set(row.category, list);
  }

  function toggleCollapsed(category: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek op naam, verdieping of kamer…"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:max-w-xs"
        />
        <div className="flex gap-1 rounded-lg bg-surface p-1 shadow-sm">
          {(["alles", "nu", "later"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1 text-sm capitalize transition ${
                filter === f
                  ? "bg-[var(--huis-accent)] text-white"
                  : "text-muted hover:bg-black/5"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {CATEGORIEEN.map((category) => {
        const items = byCategory.get(category) ?? [];
        if (items.length === 0) return null;
        const subtotaalNu = items.reduce((sum, r) => sum + Number(r.amount_now), 0);
        const subtotaalLater = items.reduce((sum, r) => sum + Number(r.amount_later), 0);
        const subtotaalBetaald = items.reduce((sum, r) => sum + Number(r.paid_amount), 0);
        const voortgang = subtotaalNu > 0 ? Math.min(100, (subtotaalBetaald / subtotaalNu) * 100) : 0;
        const isCollapsed = collapsed.has(category);

        return (
          <div key={category} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => toggleCollapsed(category)}
              className="flex items-center justify-between gap-3 px-1 text-left"
            >
              <div className="flex min-w-0 items-center gap-2">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`shrink-0 text-muted transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                </svg>
                <h3 className="text-sm font-medium text-foreground">
                  {category} <span className="text-muted">({items.length})</span>
                </h3>
                {subtotaalNu > 0 && (
                  <div className="hidden h-1.5 w-24 shrink-0 rounded-full bg-black/10 sm:block">
                    <div
                      className="h-1.5 rounded-full bg-[var(--huis-groen)]"
                      style={{ width: `${voortgang}%` }}
                    />
                  </div>
                )}
              </div>
              <span className="shrink-0 text-sm text-muted">
                {formatCurrency(subtotaalNu)} nu · {formatCurrency(subtotaalLater)} later
              </span>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-border rounded-xl bg-surface shadow-sm">
                {items.map((row) => {
                  const openstaand = Number(row.amount_now) - Number(row.paid_amount);
                  const plek = [row.floor, row.room].filter(Boolean).join(" · ");
                  const linkedTask = row.planning_task_id ? taskById.get(row.planning_task_id) : null;

                  if (row.id === editId) {
                    return (
                      <div key={row.id} className="bg-black/5 p-4">
                        <form
                          onSubmit={(e) => handleEditSubmit(row.id, e)}
                          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                        >
                          <input
                            name="item"
                            defaultValue={row.item}
                            required
                            className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm sm:col-span-3"
                          />
                          <input
                            list="verdiepingen"
                            name="floor"
                            defaultValue={row.floor ?? ""}
                            placeholder="Verdieping"
                            className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                          />
                          <input
                            name="room"
                            defaultValue={row.room ?? ""}
                            placeholder="Kamer"
                            className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                          />
                          <select
                            name="category"
                            defaultValue={row.category}
                            required
                            className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                          >
                            {CATEGORIEEN.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted">Nu (€)</label>
                            <input
                              type="number"
                              name="amount_now"
                              step="0.01"
                              min="0"
                              defaultValue={row.amount_now}
                              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted">Al betaald (€)</label>
                            <input
                              type="number"
                              name="paid_amount"
                              step="0.01"
                              min="0"
                              defaultValue={row.paid_amount}
                              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted">Later (€)</label>
                            <input
                              type="number"
                              name="amount_later"
                              step="0.01"
                              min="0"
                              defaultValue={row.amount_later}
                              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label className="text-xs text-muted">Gekoppelde klus</label>
                            <select
                              name="planning_task_id"
                              defaultValue={row.planning_task_id ?? ""}
                              className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                            >
                              <option value="">Geen</option>
                              {planningTasks.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted">
                              {row.receipt_path ? "Vervang bonnetje" : "Bonnetje toevoegen"}
                            </label>
                            <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
                          </div>
                          {editError && (
                            <p className="text-xs text-danger sm:col-span-3">{editError}</p>
                          )}
                          <div className="flex gap-2 sm:col-span-3">
                            <button
                              type="submit"
                              disabled={savingEdit}
                              className="rounded-lg bg-[var(--huis-accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
                            >
                              {savingEdit ? "Bezig…" : "Opslaan"}
                            </button>
                            <Link
                              href="/dashboard/aankopen"
                              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:bg-black/5"
                            >
                              Annuleren
                            </Link>
                          </div>
                        </form>
                      </div>
                    );
                  }

                  return (
                    <div key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div>
                          <span className="text-sm font-medium text-foreground">{row.item}</span>
                          {plek && <span className="ml-2 text-xs text-muted">{plek}</span>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {receiptUrls[row.id] && (
                            <a
                              href={receiptUrls[row.id]}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-[var(--huis-accent)] underline"
                            >
                              bonnetje
                            </a>
                          )}
                          {linkedTask && (
                            <Link
                              href="/dashboard/planning"
                              className="text-xs text-muted underline hover:text-[var(--huis-accent)]"
                            >
                              klus: {linkedTask.name}
                            </Link>
                          )}
                        </div>
                      </div>
                      <div className="text-right text-sm whitespace-nowrap">
                        {row.amount_now > 0 ? (
                          <>
                            <span className="font-medium text-foreground">
                              {formatCurrency(row.amount_now)}
                            </span>
                            {openstaand > 0 ? (
                              <span className="ml-1.5 text-xs text-danger">
                                nog {formatCurrency(openstaand)}
                              </span>
                            ) : (
                              <span className="ml-1.5 text-xs text-[var(--huis-groen)]">betaald</span>
                            )}
                          </>
                        ) : row.amount_later > 0 ? (
                          <span className="text-xs text-muted">gepland voor later</span>
                        ) : (
                          <span className="text-xs text-muted">nog geen bedrag</span>
                        )}
                        {row.amount_now > 0 && row.amount_later > 0 && (
                          <span className="ml-1.5 text-xs text-muted">
                            +{formatCurrency(row.amount_later)} later
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-3">
                        <Link
                          href={`/dashboard/aankopen?edit=${row.id}`}
                          className="text-xs text-muted hover:text-[var(--huis-accent)]"
                        >
                          Bewerken
                        </Link>
                        <form action={deletePurchase.bind(null, row.id)}>
                          <button type="submit" className="text-xs text-muted hover:text-danger">
                            Verwijderen
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {filtered.length === 0 && (
        <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">
          Niets gevonden voor deze zoekopdracht/filter.
        </p>
      )}
    </div>
  );
}
