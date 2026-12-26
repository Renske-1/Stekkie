"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_COLOR_CLASSES, activeSection, isLinkActive, type NavSection } from "@/lib/navigation";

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
      className="mb-6 flex shrink-0 overflow-hidden border-b border-border print:hidden"
    >
      {section.links.map((link) => {
        const active = isLinkActive(link, pathname);
        return (
          <Link
            key={link.key}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex min-w-0 flex-1 items-center justify-center border-b-2 px-1 py-2 text-center text-xs leading-tight break-words transition sm:flex-none sm:px-3 sm:text-sm ${
              active
                ? `${NAV_COLOR_CLASSES[section.color].tab} font-bold`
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
