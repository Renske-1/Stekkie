"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import AddCard from "@/components/ui/AddCard";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { formatCurrency, formatDate } from "@/lib/format";
import { uploadFile } from "@/lib/supabase/upload";
import { CONTRACT_CATEGORIES, contractStatus, totalMonthlyCost, type Contract, type ContractLevel } from "@/lib/contracts";
import { addContract, deleteContract, updateContract } from "./actions";

const NOTICE_OPTIONS = [0, 14, 30, 60, 90];

const BADGE: Record<ContractLevel, string> = {
  nu: "bg-danger/10 text-danger",
  binnenkort: "bg-yellow-500/10 text-yellow-700",
  later: "bg-success/10 text-[var(--huis-groen)]",
  gemist: "bg-black/5 text-muted",
  verstreken: "bg-black/5 text-muted",
  "geen-datum": "bg-black/5 text-muted",
};

function statusText(c: Contract, today: string) {
  const s = contractStatus(c, today);
  if (c.category === "garantie" && c.end_date) {
    return s.level === "verstreken" ? `Garantie verlopen op ${formatDate(c.end_date)}` : `Garantie tot ${formatDate(c.end_date)} (nog ${s.daysToEnd} ${s.daysToEnd === 1 ? "dag" : "dagen"})`;
  }
  switch (s.level) {
    case "geen-datum":
      return "Nog geen einddatum";
    case "verstreken":
      return "Einddatum voorbij: pas de datum aan";
    case "gemist":
      return c.auto_renews ? `Opzegtermijn voorbij, loopt door tot ${formatDate(c.end_date!)}` : `Loopt tot ${formatDate(c.end_date!)}`;
    default:
      return `Opzeggen kan tot ${formatDate(s.deadline!)} (nog ${s.daysToDeadline} ${s.daysToDeadline === 1 ? "dag" : "dagen"})`;
  }
}

function Fields({ contract }: { contract?: Contract }) {
  return (
    <>
      <Input label="Naam" name="name" defaultValue={contract?.name ?? ""} placeholder="Energiecontract, of bijvoorbeeld wasmachine" required />
      <Input label="Bij wie (optioneel)" name="provider" defaultValue={contract?.provider ?? ""} placeholder="Eneco" />
      <Select label="Soort" name="category" defaultValue={contract?.category ?? "overig"}>
        {Object.entries(CONTRACT_CATEGORIES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Input label="Per maand (€, optioneel)" type="number" name="monthly_cost" step="0.01" min="0" defaultValue={contract?.monthly_cost ?? ""} />
      <Input label="Einddatum, verlengdatum of einde van de garantie" type="date" name="end_date" defaultValue={contract?.end_date ?? ""} />
      <Select label="Opzegtermijn" name="notice_days" defaultValue={String(contract?.notice_days ?? 30)}>
        {NOTICE_OPTIONS.map((d) => (
          <option key={d} value={d}>
            {d === 0 ? "Geen" : `${d} dagen`}
          </option>
        ))}
      </Select>
      <label className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
        <input type="checkbox" name="auto_renews" defaultChecked={contract?.auto_renews ?? true} className="h-4 w-4" />
        Wordt vanzelf verlengd als je niet opzegt
      </label>
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Bonnetje of garantiebewijs (optioneel){contract?.receipt_path ? ", een nieuw bestand vervangt het huidige" : ""}</label>
        <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
      </div>
      <div className="sm:col-span-2">
        <Input label="Notitie (optioneel)" name="notes" defaultValue={contract?.notes ?? ""} placeholder="Klantnummer, contactgegevens" />
      </div>
    </>
  );
}

/** Het bewijs gaat rechtstreeks naar de opslag (geen limiet van de server); de actie krijgt alleen het pad. */
async function withReceipt(formData: FormData) {
  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) formData.set("receipt_path", await uploadFile("documenten", "contracten", receipt));
  formData.delete("receipt");
  return formData;
}

export default function ContractList({ contracts, today, receiptUrls = {} }: { contracts: Contract[]; today: string; receiptUrls?: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = contracts.find((c) => c.id === editingId) ?? null;

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addContract(await withReceipt(new FormData(form)));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setSaving(true);
    try {
      await updateContract(editing.id, await withReceipt(new FormData(e.currentTarget)));
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  const attention = contracts.filter((c) => ["nu", "binnenkort"].includes(contractStatus(c, today).level)).length;

  return (
    <>
      {contracts.length > 0 && (
        <StatGrid columns={2}>
          <StatCard label="Contracten" value={String(contracts.length)} hint={attention > 0 ? `${attention} met een opzegdatum binnen 90 dagen` : undefined} />
          <StatCard label="Samen per maand" value={formatCurrency(totalMonthlyCost(contracts))} tone="muted" hint="Van de contracten waar je een bedrag bij invulde" />
        </StatGrid>
      )}

      <AddCard open={open} onOpenChange={setOpen} label="Nieuw contract" title="Nieuw contract">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Fields />
          {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      {contracts.length === 0 ? (
        <EmptyState scene="map" title="Nog geen contracten">
          Voeg je energie-, internet- of verzekeringscontract toe, dan houdt Stekkie de opzegdatum bij.
        </EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-xl bg-surface shadow-sm">
          {contracts.map((c) => {
            const level = contractStatus(c, today).level;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <button type="button" onClick={() => { setError(null); setEditingId(c.id); }} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-medium text-foreground hover:text-[var(--huis-accent)]">{c.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {CONTRACT_CATEGORIES[c.category] ?? "Overig"}
                    {c.provider ? ` · ${c.provider}` : ""}
                    {c.monthly_cost !== null ? ` · ${formatCurrency(Number(c.monthly_cost))} per maand` : ""}
                  </span>
                </button>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${BADGE[level]}`}>{statusText(c, today)}</span>
                {c.receipt_path && receiptUrls[c.receipt_path] && (
                  <a href={receiptUrls[c.receipt_path]} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--huis-accent)] hover:underline">
                    Bewijs
                  </a>
                )}
                <ConfirmDeleteButton action={deleteContract.bind(null, c.id)} />
              </li>
            );
          })}
        </ul>
      )}

      <EditDialog open={editing !== null} onClose={() => setEditingId(null)} title="Contract bewerken">
        {editing && (
          <form onSubmit={handleEdit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Fields contract={editing} />
            {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
            <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
