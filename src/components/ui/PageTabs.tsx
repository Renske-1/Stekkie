import Link from "next/link";

/** Tabbladen bovenaan twee pagina's die bij elkaar horen; het actieve tabblad is gekleurd. */
export default function PageTabs({ tabs, active }: { tabs: { href: string; label: string }[]; active: string }) {
  return (
    <nav className="flex w-full max-w-full gap-1 overflow-hidden rounded-2xl border border-border bg-surface p-1 sm:w-fit sm:rounded-full" aria-label="Onderdelen">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === active ? "page" : undefined}
          className={`flex min-w-0 flex-1 items-center justify-center rounded-full px-1.5 py-1.5 text-center text-xs leading-tight transition sm:flex-none sm:px-4 sm:text-sm ${tab.href === active ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:text-foreground"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
