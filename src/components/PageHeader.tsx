"use client";

import { usePathname } from "next/navigation";
import { NAV_COLOR_CLASSES, pageColor } from "@/lib/navigation";

/** De kop van een pagina, in de vaste kleur van het onderdeel. Op de telefoon alleen het icoon en de titel: daar kost de uitleg te veel ruimte. */
export default function PageHeader({
  icon,
  title,
  subtitle,
}: {
  icon: string;
  title: string;
  subtitle?: string;
}) {
  const color = pageColor(usePathname());
  return (
    <div className="fade-up flex items-center gap-3 sm:gap-4">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${NAV_COLOR_CLASSES[color].active}`}
      >
        <svg className="h-5 w-5 sm:h-6 sm:w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon} />
        </svg>
      </span>
      <div>
        <h1 className="text-xl leading-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted max-sm:hidden">{subtitle}</p>}
      </div>
    </div>
  );
}
