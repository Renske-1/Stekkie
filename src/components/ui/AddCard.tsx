"use client";

export default function AddCard({
  open,
  onOpenChange,
  label,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className="flex w-fit items-center gap-2 self-start rounded-xl bg-surface px-5 py-3 text-sm text-muted shadow-sm hover:text-[var(--huis-accent)]"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
        {label}
      </button>
    );
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">{title}</h2>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Sluiten"
          className="rounded-lg p-1 text-muted hover:bg-black/5"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
}
