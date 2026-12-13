"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { addDays, monthRange } from "@/lib/format";
import type { ExternalOccurrence } from "@/lib/externalCalendar";
import {
  monthGridRange,
  occurrencesBetween,
  REPEAT_LABEL,
  timeLabel,
  type AgendaEvent,
  type ForWhom,
  type Occurrence,
} from "@/lib/agenda";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import EditDialog from "@/components/ui/EditDialog";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { addEvent, deleteEvent, updateEvent } from "./actions";

type Person = "person1" | "person2";
type Names = { person1: string; person2: string };

const WEEKDAYS = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];

const WHOM_STYLE: Record<ForWhom, { dot: string; chip: string }> = {
  samen: { dot: "bg-[var(--huis-accent)]", chip: "bg-accent/15 text-foreground" },
  person1: { dot: "bg-nav-blue", chip: "bg-nav-blue/15 text-foreground" },
  person2: { dot: "bg-nav-plum", chip: "bg-nav-plum/15 text-foreground" },
};

const dayFormat = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function dayTitle(date: string) {
  const text = dayFormat.format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function EventForm({
  event,
  defaultDate,
  names,
  myPerson,
  hasKids,
  onDone,
}: {
  event: AgendaEvent | null;
  defaultDate: string;
  names: Names;
  myPerson: Person | null;
  hasKids: boolean;
  onDone: () => void;
}) {
  const { showToast } = useToast();
  const [allDay, setAllDay] = useState(event ? event.all_day : true);
  const [repeat, setRepeat] = useState(event?.repeat ?? "geen");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      if (event) await updateEvent(event.id, formData);
      else await addEvent(formData);
      showToast(event ? "Afspraak bijgewerkt." : "Afspraak toegevoegd.");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  const who = (person: Person) => `${names[person]}${person === myPerson ? " (jij)" : ""}`;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Wat?" name="title" defaultValue={event?.title ?? ""} required maxLength={120} placeholder="Bijv. tandarts, verjaardag oma" />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Datum" type="date" name="date" defaultValue={event?.date ?? defaultDate} required />
        <Input label="Tot en met (optioneel)" type="date" name="end_date" defaultValue={event?.end_date ?? ""} />
      </div>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" name="all_day" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-4 w-4" />
        Hele dag
      </label>
      {!allDay && (
        <div className="grid grid-cols-2 gap-4">
          <Input label="Van" type="time" name="start_time" defaultValue={event?.start_time?.slice(0, 5) ?? "09:00"} required />
          <Input label="Tot (optioneel)" type="time" name="end_time" defaultValue={event?.end_time?.slice(0, 5) ?? ""} />
        </div>
      )}
      <Select label="Voor wie?" name="for_whom" defaultValue={event?.for_whom ?? "samen"}>
        <option value="samen">Samen</option>
        <option value="person1">{who("person1")}</option>
        <option value="person2">{who("person2")}</option>
      </Select>
      <div className="grid grid-cols-2 gap-4">
        <Select label="Herhalen" name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value as AgendaEvent["repeat"])}>
          {Object.entries(REPEAT_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        {repeat !== "geen" && (
          <Input label="Herhalen tot (optioneel)" type="date" name="repeat_until" defaultValue={event?.repeat_until ?? ""} />
        )}
      </div>
      <Input label="Notitie (optioneel)" name="note" defaultValue={event?.note ?? ""} maxLength={500} />
      {hasKids && (
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" name="kids_can_see" defaultChecked={event?.kids_can_see ?? false} className="h-4 w-4" />
          Zichtbaar voor de kinderen (ze zien titel, tijd en notitie)
        </label>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Bezig…" : event ? "Opslaan" : "Toevoegen"}
        </Button>
        {event && (
          <ConfirmDeleteButton
            action={async () => {
              await deleteEvent(event.id);
              onDone();
            }}
            confirmText={event.repeat !== "geen" ? "Verwijdert alle herhalingen. Weet je het zeker?" : undefined}
          />
        )}
      </div>
    </form>
  );
}

export default function AgendaView({
  events,
  month,
  today,
  names,
  myPerson,
  external,
  feedErrors,
  hasKids,
}: {
  events: AgendaEvent[];
  month: string;
  today: string;
  names: Names;
  myPerson: Person | null;
  external: ExternalOccurrence[];
  feedErrors: string[];
  hasKids: boolean;
}) {
  const { start, end } = monthRange(month);
  const defaultDay = today >= start && today <= end ? today : start;
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingDate, setAddingDate] = useState<string | null>(null);

  const { gridStart, gridEnd, weeks } = monthGridRange(month);

  const occurrences = useMemo(() => occurrencesBetween(events, gridStart, gridEnd), [events, gridStart, gridEnd]);
  const byDay = useMemo(() => {
    const map = new Map<string, Occurrence[]>();
    for (const o of occurrences) map.set(o.date, [...(map.get(o.date) ?? []), o]);
    return map;
  }, [occurrences]);

  const extByDay = useMemo(() => {
    const map = new Map<string, ExternalOccurrence[]>();
    for (const e of external) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [external]);

  const monthOccurrences = occurrences.filter((o) => o.date >= start && o.date <= end);
  const monthExternal = external.filter((e) => e.date >= start && e.date <= end);
  const selectedList = byDay.get(selectedDay) ?? [];
  const selectedExternal = extByDay.get(selectedDay) ?? [];
  const editing = events.find((e) => e.id === editingId) ?? null;

  const whomLabel = (whom: ForWhom) =>
    whom === "samen" ? "Samen" : `${names[whom]}${whom === myPerson ? " (jij)" : ""}`;

  const renderRow = (o: Occurrence, key: string, showDate = false) => {
    return (
      <button
        key={key}
        type="button"
        onClick={() => setEditingId(o.event.id)}
        className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-black/5"
      >
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${WHOM_STYLE[o.event.for_whom].dot}`} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{o.event.title}</span>
          <span className="block text-xs text-muted">
            {showDate && `${dayTitle(o.date)} · `}
            {timeLabel(o.event)} · {whomLabel(o.event.for_whom)}
            {o.event.repeat !== "geen" && ` · ${REPEAT_LABEL[o.event.repeat].toLowerCase()}`}
          </span>
          {o.event.note && <span className="block truncate text-xs text-muted">{o.event.note}</span>}
        </span>
      </button>
    );
  };

  const externalTime = (e: ExternalOccurrence) =>
    e.allDay || !e.startTime ? "Hele dag" : e.endTime ? `${e.startTime} – ${e.endTime}` : e.startTime;

  const renderExternalRow = (e: ExternalOccurrence, key: string, showDate = false) => {
    const content = (
      <>
        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-black/30" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{e.title}</span>
          <span className="block text-xs text-muted">
            {showDate && `${dayTitle(e.date)} · `}
            {externalTime(e)} · {e.feedName}
          </span>
        </span>
      </>
    );
    return e.href ? (
      <Link key={key} href={e.href} className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-black/5">
        {content}
      </Link>
    ) : (
      <div key={key} className="flex items-start gap-3 rounded-lg px-2 py-2">
        {content}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {feedErrors.length > 0 && (
        <p className="rounded-xl bg-yellow-500/10 p-4 text-sm text-yellow-700">
          Kon {feedErrors.length === 1 ? "de agenda" : "de agenda's"} {feedErrors.join(", ")} nu niet laden. Probeer het later
          nog eens, of controleer de link onder &quot;Andere agenda&apos;s tonen&quot;.
        </p>
      )}
      <div className="rounded-xl bg-surface p-3 shadow-sm sm:p-5">
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: weeks * 7 }, (_, i) => {
            const date = addDays(gridStart, i);
            const inMonth = date >= start && date <= end;
            const list = byDay.get(date) ?? [];
            const extList = extByDay.get(date) ?? [];
            const isToday = date === today;
            const selected = date === selectedDay;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDay(date)}
                aria-label={`${dayTitle(date)}, ${list.length + extList.length} afspraken`}
                aria-pressed={selected}
                className={`flex min-h-14 flex-col items-stretch gap-0.5 rounded-lg p-1 text-left transition sm:min-h-20 ${
                  selected ? "bg-accent/15 ring-1 ring-[var(--huis-accent)]" : "hover:bg-black/5"
                } ${inMonth ? "" : "opacity-40"}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center self-start rounded-full text-xs ${
                    isToday ? "bg-[var(--huis-accent)] font-semibold text-white" : "text-foreground"
                  }`}
                >
                  {Number(date.slice(8, 10))}
                </span>
                <span className="flex flex-wrap gap-0.5 sm:hidden">
                  {list.slice(0, 4).map((o, k) => (
                    <span key={k} className={`h-1.5 w-1.5 rounded-full ${WHOM_STYLE[o.event.for_whom].dot}`} />
                  ))}
                  {extList.slice(0, 3).map((_, k) => (
                    <span key={`e${k}`} className="h-1.5 w-1.5 rounded-full bg-black/30" />
                  ))}
                </span>
                <span className="hidden flex-col gap-0.5 sm:flex">
                  {list.slice(0, 2).map((o, k) => (
                    <span key={k} className={`truncate rounded px-1 text-[11px] leading-4 ${WHOM_STYLE[o.event.for_whom].chip}`}>
                      {o.event.title}
                    </span>
                  ))}
                  {list.length < 2 &&
                    extList.slice(0, 2 - list.length).map((e, k) => (
                      <span key={`e${k}`} className="truncate rounded bg-black/10 px-1 text-[11px] leading-4 text-muted">
                        {e.title}
                      </span>
                    ))}
                  {list.length + extList.length > 2 && (
                    <span className="px-1 text-[11px] text-muted">+{list.length + extList.length - 2} meer</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {(["samen", "person1", "person2"] as const).map((whom) => (
            <span key={whom} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${WHOM_STYLE[whom].dot}`} /> {whomLabel(whom)}
            </span>
          ))}
          {external.length > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-black/30" /> Andere agenda
            </span>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-foreground">{dayTitle(selectedDay)}</h2>
          <Button type="button" onClick={() => setAddingDate(selectedDay)}>
            + Afspraak toevoegen
          </Button>
        </div>
        {selectedList.length + selectedExternal.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Geen afspraken op deze dag.</p>
        ) : (
          <div className="mt-2 flex flex-col">
            {selectedList.map((o, i) => renderRow(o, `${o.event.id}-${i}`))}
            {selectedExternal.map((e) => renderExternalRow(e, e.key))}
          </div>
        )}
      </div>

      <CollapsibleSection id="agenda-alle-afspraken" title={`Alle afspraken deze maand (${monthOccurrences.length + monthExternal.length})`}>
        <div className="rounded-xl bg-surface p-5 shadow-sm">
        {monthOccurrences.length + monthExternal.length === 0 ? (
          <p className="text-sm text-muted">Nog geen afspraken in deze maand.</p>
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {[
              ...monthOccurrences.map((o, i) => ({ date: o.date, node: renderRow(o, `${o.event.id}-${o.date}-${i}`, true) })),
              ...monthExternal.map((e) => ({ date: e.date, node: renderExternalRow(e, e.key, true) })),
            ]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((item) => item.node)}
          </div>
        )}
        </div>
      </CollapsibleSection>

      <EditDialog open={addingDate !== null} onClose={() => setAddingDate(null)} title="Nieuwe afspraak">
        {addingDate !== null && (
          <EventForm event={null} defaultDate={addingDate} names={names} myPerson={myPerson} hasKids={hasKids} onDone={() => setAddingDate(null)} />
        )}
      </EditDialog>

      <EditDialog open={editing !== null} onClose={() => setEditingId(null)} title="Afspraak bewerken">
        {editing && (
          <EventForm
            key={editing.id}
            event={editing}
            defaultDate={editing.date}
            names={names}
            myPerson={myPerson}
            hasKids={hasKids}
            onDone={() => setEditingId(null)}
          />
        )}
      </EditDialog>
    </div>
  );
}
