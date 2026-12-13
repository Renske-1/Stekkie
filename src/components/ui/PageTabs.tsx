import Link from "next/link";

/** Tabbladen bovenaan twee pagina's die bij elkaar horen; het actieve tabblad is gekleurd. */
export default function PageTabs({ tabs, active }: { tabs: { href: string; label: string }[]; active: string }) {
  return (
    <nav className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1" aria-label="Onderdelen">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === active ? "page" : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition sm:px-4 ${tab.href === active ? "bg-[var(--huis-accent)] text-white" : "text-muted hover:text-foreground"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
