"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import AddCard from "@/components/ui/AddCard";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import { daysBetween, formatCurrency, formatDate } from "@/lib/format";
import { maintenanceSummary, VEHICLE_REMINDER_DAYS, type Vehicle, type VehicleMaintenance } from "@/lib/vehicles";
import { addMaintenance, addVehicle, deleteMaintenance, deleteVehicle, updateVehicle } from "./actions";

function VehicleFields({ vehicle }: { vehicle?: Vehicle }) {
  return (
    <>
      <Input label="Naam" name="name" defaultValue={vehicle?.name ?? ""} placeholder="Volkswagen Golf" required />
      <Input label="Kenteken (optioneel)" name="license_plate" defaultValue={vehicle?.license_plate ?? ""} placeholder="AB-123-C" />
      <Input label="APK geldig tot (optioneel)" type="date" name="apk_date" defaultValue={vehicle?.apk_date ?? ""} />
      <Input label="Verzekeraar (optioneel)" name="insurer" defaultValue={vehicle?.insurer ?? ""} />
      <Input label="Verzekering verlengt op (optioneel)" type="date" name="insurance_renewal" defaultValue={vehicle?.insurance_renewal ?? ""} />
      <Input label="Wegenbelasting per kwartaal (€, optioneel)" type="number" step="0.01" min="0" name="road_tax" defaultValue={vehicle?.road_tax ?? ""} />
      <div className="sm:col-span-2">
        <Input label="Notities (optioneel)" name="notes" defaultValue={vehicle?.notes ?? ""} placeholder="Bijvoorbeeld bandenmaat of pechhulp" />
      </div>
    </>
  );
}

/** Een datum met een gekleurd label als die binnen 30 dagen valt of al voorbij is. */
function DueBadge({ label, date, today }: { label: string; date: string | null; today: string }) {
  if (!date) return null;
  const days = daysBetween(today, date);
  const tone = days < 0 ? "bg-danger/10 text-danger" : days <= VEHICLE_REMINDER_DAYS ? "bg-yellow-500/10 text-yellow-700" : "bg-black/5 text-muted";
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone}`}>
      {label} {formatDate(date)}
    </span>
  );
}

function MaintenanceLog({ vehicleId, entries }: { vehicleId: string; entries: VehicleMaintenance[] }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const summary = maintenanceSummary(entries);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addMaintenance(vehicleId, new FormData(form));
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-foreground">Onderhoud</h3>
        {entries.length > 0 && (
          <span className="text-xs text-muted">
            Totaal {formatCurrency(summary.total)}
            {summary.lastMileage !== null ? ` · laatste stand ${summary.lastMileage.toLocaleString("nl-NL")} km` : ""}
          </span>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-muted">Nog geen onderhoud genoteerd.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {entries.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-foreground">{m.description}</span>
                <span className="block text-xs text-muted">
                  {formatDate(m.date)}
                  {m.mileage !== null ? ` · ${m.mileage.toLocaleString("nl-NL")} km` : ""}
                </span>
              </span>
              {m.amount !== null && <span className="text-sm text-foreground">{formatCurrency(m.amount)}</span>}
              <ConfirmDeleteButton action={deleteMaintenance.bind(null, m.id)} />
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input label="Datum" type="date" name="date" required />
          <div className="sm:col-span-3">
            <Input label="Wat is er gedaan?" name="description" placeholder="Kleine beurt, nieuwe banden…" required />
          </div>
          <Input label="Kilometerstand (optioneel)" type="number" min="0" step="1" name="mileage" />
          <Input label="Bedrag (€, optioneel)" type="number" min="0" step="0.01" name="amount" />
          {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
          <div className="flex gap-2 sm:col-span-4">
            <Button type="submit" disabled={saving} className="sm:w-fit">
              {saving ? "Bezig…" : "Toevoegen"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
              className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:bg-black/5"
            >
              Annuleren
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="w-fit text-xs text-[var(--huis-accent)] hover:underline">
          + Onderhoud toevoegen
        </button>
      )}
    </div>
  );
}

export default function VehicleList({ vehicles, maintenance, today }: { vehicles: Vehicle[]; maintenance: VehicleMaintenance[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = vehicles.find((v) => v.id === editingId) ?? null;

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const form = e.currentTarget;
      await addVehicle(new FormData(form));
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
      await updateVehicle(editing.id, new FormData(e.currentTarget));
      setEditingId(null);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AddCard open={open} onOpenChange={setOpen} label="Auto toevoegen" title="Auto toevoegen">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <VehicleFields />
          {error && <p className="text-xs text-danger sm:col-span-2">{error}</p>}
          <Button type="submit" disabled={saving} className="sm:w-fit">
            {saving ? "Bezig…" : "Toevoegen"}
          </Button>
        </form>
      </AddCard>

      {vehicles.length === 0 ? (
        <EmptyState scene="auto" title="Nog geen auto">
          Voeg je auto toe, dan herinnert Stekkie je een maand van tevoren aan de APK en het verlengen van je verzekering.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          {vehicles.map((v) => (
            <section key={v.id} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-foreground">{v.name}</h2>
                  <p className="text-xs text-muted">
                    {[
                      v.license_plate,
                      v.insurer ? `verzekerd bij ${v.insurer}` : null,
                      v.road_tax !== null ? `wegenbelasting ${formatCurrency(v.road_tax)} per kwartaal` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Nog geen gegevens ingevuld"}
                  </p>
                  {v.notes && <p className="mt-1 text-xs text-muted">{v.notes}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEditingId(v.id);
                    }}
                    className="text-xs text-[var(--huis-accent)] hover:underline"
                  >
                    Bewerken
                  </button>
                  <ConfirmDeleteButton action={deleteVehicle.bind(null, v.id)} confirmText="Auto en onderhoud verwijderen?" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <DueBadge label="APK tot" date={v.apk_date} today={today} />
                <DueBadge label="Verzekering verlengt" date={v.insurance_renewal} today={today} />
              </div>
              <MaintenanceLog vehicleId={v.id} entries={maintenance.filter((m) => m.vehicle_id === v.id)} />
            </section>
          ))}
        </div>
      )}

      <EditDialog open={editing !== null} onClose={() => setEditingId(null)} title="Auto bewerken">
        {editing && (
          <form key={editing.id} onSubmit={handleEdit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <VehicleFields vehicle={editing} />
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
