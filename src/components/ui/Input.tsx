import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & { label: string; hint?: string };

export default function Input({ label, hint, id, name, className = "", ...rest }: InputProps) {
  const inputId = id ?? name;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-xs text-muted">
        {label}
      </label>
      <input
        id={inputId}
        name={name}
        className={`rounded-xl border border-border bg-surface px-3 py-2 text-sm transition focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25 ${className}`}
        {...rest}
      />
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
