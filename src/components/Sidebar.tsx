"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";
import Logo from "@/components/Logo";
import type { Reminder } from "@/lib/notifications";
import {
  NAV_COLOR_CLASSES,
  TOP_LINK,
  MELDINGEN_LINK,
  BEHEER_LINK,
  activeSection,
  type NavColor,
  type NavSection,
} from "@/lib/navigation";

function NavIcon({ path, color, active }: { path: string; color: NavColor; active: boolean }) {
  const classes = NAV_COLOR_CLASSES[color];
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
        active ? classes.active : classes.badge
      }`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

/** Icoon in de balk onderin op de telefoon: groot en in de tekstkleur, zodat het goed opvalt. */
function BarIcon({ path }: { path: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export default function Sidebar({
  reminders = [],
  sections = [],
  isAdmin = false,
}: {
  reminders?: Reminder[];
  sections?: NavSection[];
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = activeSection(sections, pathname);
  const onOverview = pathname === TOP_LINK.href;

  // Op de telefoon staan Overzicht en de eerste drie knoppen vast onderin; de rest zit achter "Meer".
  const barSections = sections.slice(0, 3);
  const moreActive = !onOverview && !barSections.some((s) => s.id === current?.id);

  const itemClass = (active: boolean) =>
    `flex items-center gap-3 rounded-full px-2 py-1.5 text-sm transition ${
      active ? "bg-white/[0.09] text-white ring-1 ring-inset ring-white/10" : "text-gray-200 hover:bg-white/10"
    }`;

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between bg-[var(--hero-bg)] px-4 py-3 text-white md:hidden print:hidden">
        <Link href={TOP_LINK.href}>
          <Logo className="h-8 w-auto" tone="onDark" />
        </Link>
        <NotificationBell reminders={reminders} />
      </div>

      <nav
        aria-label="Hoofdmenu"
        className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-border bg-[var(--color-surface-solid)] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] text-foreground shadow-[0_-6px_20px_rgba(18,56,44,0.1)] md:hidden print:hidden"
      >
        {[
          { id: "overzicht", href: TOP_LINK.href, label: TOP_LINK.label, icon: TOP_LINK.icon, color: TOP_LINK.color, active: onOverview },
          ...barSections.map((s) => ({ id: s.id, href: s.links[0].href, label: s.label, icon: s.icon, color: s.color, active: current?.id === s.id })),
        ].map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-bold transition ${
              item.active ? NAV_COLOR_CLASSES[item.color].bar : "text-muted active:bg-black/5"
            }`}
          >
            <BarIcon path={item.icon} />
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-bold transition ${
            moreActive ? NAV_COLOR_CLASSES[current?.color ?? "accent"].bar : "text-muted active:bg-black/5"
          }`}
        >
          <BarIcon path="M4 6h16M4 12h16M4 18h16" />
          Meer
        </button>
      </nav>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        // Bewust een gewone `transform` en geen Tailwind `translate-x-*`: die werken via CSS-variabelen
        // (@property) en het losse `translate`-kenmerk, en Safari op de iPhone schoof het menu daarmee niet
        // in beeld — het scherm werd wel donker, maar het menu bleef buiten beeld. Op de telefoon schuift
        // het menu van rechts in (via "Meer" onderin); vanaf md staat het vast links.
        className={`on-dark print:hidden fixed inset-y-0 right-0 md:right-auto md:left-0 z-50 flex w-64 shrink-0 flex-col justify-between overflow-y-auto bg-gradient-to-b from-[#0f5139] to-[#0c3a2b] border-l md:border-l-0 md:border-r border-white/5 text-white transition-[transform] duration-200 md:static md:z-auto md:w-60 md:[transform:none] ${
          open ? "[transform:none]" : "[transform:translateX(100%)]"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-6">
            <Link href={TOP_LINK.href} onClick={() => setOpen(false)}>
              <Logo className="h-8 w-auto" tone="onDark" />
            </Link>
            <div className="flex items-center gap-1">
              <span className="hidden md:inline-flex">
                <NotificationBell reminders={reminders} />
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Menu sluiten"
                className="rounded-lg p-1 hover:bg-white/10 md:hidden"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>
          {isAdmin && (
            <div className="-mt-4 px-5 pb-4">
              <span className="inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-gray-300 uppercase">
                Beheerder
              </span>
            </div>
          )}
          <div className="px-3 pb-4">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new Event("mijnhuisje:open-search"));
              }}
              className="flex w-full items-center justify-between rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-sm text-gray-300 hover:bg-white/[0.12]"
            >
              <span className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="M21 21l-4.3-4.3" />
                </svg>
                Zoeken
              </span>
              <span className="hidden text-xs text-gray-400 md:inline">Ctrl+K</span>
            </button>
          </div>
          <nav className="flex flex-col gap-1 px-3">
            <Link href={TOP_LINK.href} onClick={() => setOpen(false)} className={`${itemClass(onOverview)} font-medium`}>
              <NavIcon path={TOP_LINK.icon} color={TOP_LINK.color} active={onOverview} />
              {TOP_LINK.label}
            </Link>
            {sections.map((section) => {
              const active = current?.id === section.id;
              return (
                <Link
                  key={section.id}
                  href={section.links[0].href}
                  onClick={() => setOpen(false)}
                  className={`${itemClass(active)} font-medium`}
                >
                  <NavIcon path={section.icon} color={section.color} active={active} />
                  {section.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1 px-3 pb-6 pt-6">
          <Link href={MELDINGEN_LINK.href} onClick={() => setOpen(false)} className={itemClass(pathname === MELDINGEN_LINK.href)}>
            <NavIcon path={MELDINGEN_LINK.icon} color={MELDINGEN_LINK.color} active={pathname === MELDINGEN_LINK.href} />
            <span className="flex-1">{MELDINGEN_LINK.label}</span>
            {reminders.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--huis-accent)] px-1 text-[10px] font-semibold text-white">
                {reminders.length}
              </span>
            )}
          </Link>
          {(() => {
            const active = pathname.startsWith(BEHEER_LINK.href) || pathname.startsWith("/dashboard/export");
            return (
              <Link href={BEHEER_LINK.href} onClick={() => setOpen(false)} className={itemClass(active)}>
                <NavIcon path={BEHEER_LINK.icon} color={BEHEER_LINK.color} active={active} />
                {BEHEER_LINK.label}
              </Link>
            );
          })()}
          <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-gray-300">
            <span>Thema</span>
            <ThemeToggle className="text-gray-300 hover:bg-white/10" />
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-300 transition hover:bg-white/10"
            >
              Uitloggen
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
