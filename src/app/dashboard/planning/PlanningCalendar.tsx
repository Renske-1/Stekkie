"use client";

import { useState } from "react";

type Task = {
  id: string;
  name: string;
  contractor: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
};

const WEEKDAGEN = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
const MAAND_NAMEN = [
  "januari",
  "februari",
  "maart",
  "april",
  "mei",
  "juni",
  "juli",
  "augustus",
  "september",
  "oktober",
  "november",
  "december",
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toISODate(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

const STATUS_STYLE: Record<string, string> = {
  gepland: "bg-black/10 text-muted",
  bezig: "bg-accent/10 text-[var(--huis-accent)]",
  klaar: "bg-success/10 text-[var(--huis-groen)]",
};

export default function PlanningCalendar({ tasks, onSelectTask }: { tasks: Task[]; onSelectTask: (id: string) => void }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  function shift(delta: number) {
    const total = month + delta;
    const newYear = year + Math.floor(total / 12);
    const newMonth = ((total % 12) + 12) % 12;
    setYear(newYear);
    setMonth(newMonth);
  }

  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = (firstOfMonth.getUTCDay() + 6) % 7;

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  function tasksOnDay(day: number) {
    const iso = toISODate(year, month, day);
    return tasks.filter((t) => {
      const start = t.start_date ?? t.end_date;
      const end = t.end_date ?? t.start_date;
      if (!start || !end) return false;
      return iso >= start && iso <= end;
    });
  }

  const todayIso = today.toISOString().slice(0, 10);

  return (
    <div className="rounded-xl bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5"
        >
          ← Vorige
        </button>
        <h3 className="text-sm font-medium text-foreground capitalize">
          {MAAND_NAMEN[month]} {year}
        </h3>
        <button
          type="button"
          onClick={() => shift(1)}
          className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-black/5"
        >
          Volgende →
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {WEEKDAGEN.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={i} className="min-h-16 sm:min-h-24" />;
          const iso = toISODate(year, month, day);
          const dayTasks = tasksOnDay(day);
          const isToday = iso === todayIso;
          return (
            <div
              key={i}
              className={`min-h-16 rounded-lg border p-1 sm:min-h-24 ${
                isToday ? "border-[var(--huis-accent)]" : "border-border"
              }`}
            >
              <p
                className={`text-xs ${
                  isToday ? "font-semibold text-[var(--huis-accent)]" : "text-muted"
                }`}
              >
                {day}
              </p>
              <div className="mt-1 flex flex-col gap-0.5">
                {dayTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTask(t.id)}
                    title={`${t.name}${t.contractor ? ` — ${t.contractor}` : ""}`}
                    className={`truncate rounded px-1 py-0.5 text-left text-[10px] leading-tight ${STATUS_STYLE[t.status] ?? STATUS_STYLE.gepland}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
