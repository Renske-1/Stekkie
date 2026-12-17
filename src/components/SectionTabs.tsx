"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeSection, isLinkActive, type NavSection } from "@/lib/navigation";

/**
 * De tabbladen van de menuknop waar je nu bent (bv. Geld: Vast budget, Huishoudboekje, Sparen). Staat bovenaan
 * elke pagina die bij een knop hoort; heeft een knop maar één pagina, dan is er niets om te kiezen.
 */
export default function SectionTabs({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname();
  const section = activeSection(sections, pathname);
  if (!section || section.links.length < 2) return null;

  return (
    <nav
      data-section-tabs=""
      aria-label={section.label}
      className="-mx-1 mb-6 flex shrink-0 gap-1 overflow-x-auto border-b border-border px-1 print:hidden"
    >
      {section.links.map((link) => {
        const active = isLinkActive(link, pathname);
        return (
          <Link
            key={link.key}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm transition ${
              active
                ? "border-[var(--huis-accent)] font-medium text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
