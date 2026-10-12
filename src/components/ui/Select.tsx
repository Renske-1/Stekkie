import type { ComponentProps } from "react";

type SelectProps = ComponentProps<"select"> & { label: string };

export default function Select({ label, id, name, className = "", children, ...rest }: SelectProps) {
  const selectId = id ?? name;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={selectId} className="text-xs text-muted">
        {label}
      </label>
      <select
        id={selectId}
        name={name}
        className={`rounded-xl border border-border bg-surface px-3 py-2 text-sm transition focus:border-[var(--huis-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--huis-accent)]/25 ${className}`}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
}
