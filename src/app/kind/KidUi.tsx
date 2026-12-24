"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import { KID_COLOR_CLASSES, kidColor } from "@/lib/kids";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "time" | "select" | "checkbox";
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string | boolean;
  maxLength?: number;
  half?: boolean;
};

const inputClass =
  "w-full rounded-2xl border-2 border-border bg-surface px-4 py-2.5 text-base focus:border-[var(--kid-color)] focus:outline-none";

/** Eén grote, vrolijke knop in de kleur van het kind. */
export function KidButton({
  color,
  className = "",
  ...rest
}: { color: string } & React.ComponentProps<"button">) {
  return (
    <button
      {...rest}
      className={`rounded-2xl px-5 py-2.5 text-base font-semibold text-white shadow-sm transition active:scale-95 disabled:opacity-60 ${KID_COLOR_CLASSES[kidColor(color)].bg} ${className}`}
    />
  );
}

/** Een formulier uit een lijst velden dat een server-actie aanroept en een melding toont. */
export function KidForm({
  fields,
  action,
  submitLabel,
  success,
  color,
}: {
  fields: Field[];
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  success: string;
  color: string;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>(
    Object.fromEntries(fields.filter((f) => f.type === "checkbox").map((f) => [f.name, Boolean(f.defaultValue)])),
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = e.currentTarget;
    try {
      await action(new FormData(form));
      form.reset();
      showToast(success);
    } catch (err) {
      setError(actionErrorMessage(err, "Dat lukte niet. Probeer het nog eens."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {fields.map((f) =>
          f.type === "checkbox" ? (
            <label key={f.name} className="col-span-2 flex items-center gap-3 text-base">
              <input
                type="checkbox"
                name={f.name}
                checked={checked[f.name]}
                onChange={(e) => setChecked((c) => ({ ...c, [f.name]: e.target.checked }))}
                className="h-5 w-5"
              />
              {f.label}
            </label>
          ) : (
            <div key={f.name} className={f.half ? "col-span-1" : "col-span-2"}>
              <label htmlFor={`kf-${f.name}`} className="mb-1 block text-sm font-medium text-foreground">
                {f.label}
              </label>
              {f.type === "select" ? (
                <select id={`kf-${f.name}`} name={f.name} defaultValue={String(f.defaultValue ?? "")} className={inputClass}>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`kf-${f.name}`}
                  name={f.name}
                  type={f.type === "number" ? "text" : (f.type ?? "text")}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  required={f.required}
                  placeholder={f.placeholder}
                  maxLength={f.maxLength}
                  defaultValue={typeof f.defaultValue === "string" ? f.defaultValue : undefined}
                  autoComplete="off"
                  className={inputClass}
                />
              )}
            </div>
          ),
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}
      <KidButton type="submit" color={color} disabled={pending} className="w-fit">
        {pending ? "Even wachten…" : submitLabel}
      </KidButton>
    </form>
  );
}

/** Kleine knop die een server-actie met een id uitvoert (verwijderen, intrekken). */
export function KidActionButton({
  action,
  label,
  confirm,
  success,
  className = "text-sm text-muted hover:text-danger",
}: {
  action: () => Promise<void>;
  label: string;
  confirm?: string;
  success: string;
  className?: string;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (confirm && !window.confirm(confirm)) return;
    setPending(true);
    try {
      await action();
      showToast(success);
    } catch (err) {
      showToast(actionErrorMessage(err, "Dat lukte niet."), "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={handleClick} disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending ? "Bezig…" : label}
    </button>
  );
}

/** In- of uitgeklapt kaartje met een formulier (zodat pagina's rustig blijven). */
export function KidFormCard({
  title,
  emoji,
  color,
  defaultOpen = false,
  children,
}: {
  title: string;
  emoji: string;
  color: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const colors = KID_COLOR_CLASSES[kidColor(color)];
  return (
    <div className="overflow-hidden rounded-3xl bg-surface shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 px-5 py-4 text-left text-lg font-semibold ${open ? colors.soft : ""}`}
      >
        <span className="text-2xl" aria-hidden="true">
          {emoji}
        </span>
        <span className="flex-1">{title}</span>
        <span aria-hidden="true" className="text-muted">
          {open ? "−" : "+"}
        </span>
      </button>
      {open && <div className="px-5 pb-5 pt-3">{children}</div>}
    </div>
  );
}

/** Geld in of uit een spaarpotje. */
export function PotjeMoney({
  goalId,
  color,
  moveMoney,
}: {
  goalId: string;
  color: string;
  moveMoney: (goalId: string, direction: "in" | "uit", formData: FormData) => Promise<void>;
}) {
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function run(direction: "in" | "uit", form: HTMLFormElement) {
    setError(null);
    setPending(true);
    try {
      await moveMoney(goalId, direction, new FormData(form));
      form.reset();
      showToast(direction === "in" ? "In je potje gestopt!" : "Uit je potje gehaald.");
    } catch (err) {
      setError(actionErrorMessage(err, "Dat lukte niet."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-medium">€</span>
        <input
          name="amount"
          inputMode="decimal"
          required
          placeholder="0,00"
          aria-label="Bedrag"
          className="w-28 rounded-2xl border-2 border-border bg-surface px-3 py-2 text-base"
        />
        <KidButton type="button" color={color} disabled={pending} onClick={(e) => run("in", e.currentTarget.form!)}>
          Erin
        </KidButton>
        <button
          type="button"
          disabled={pending}
          onClick={(e) => run("uit", e.currentTarget.form!)}
          className="rounded-2xl border-2 border-border px-4 py-2 text-base font-semibold disabled:opacity-60"
        >
          Eruit
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
