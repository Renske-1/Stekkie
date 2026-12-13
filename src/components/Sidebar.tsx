"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";
import Logo from "@/components/Logo";
import type { Reminder } from "@/lib/notifications";
import {
  NAV_COLOR_CLASSES,
  TOP_LINK,
  EXPORT_LINK,
  MELDINGEN_LINK,
  BEHEER_LINK,
  computeEffectiveNavGroups,
  type NavColor,
  type NavConfig,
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

export default function Sidebar({
  reminders = [],
  hiddenPages = [],
  navConfig,
  isAdmin = false,
  renovationMode = false,
}: {
  reminders?: Reminder[];
  hiddenPages?: string[];
  navConfig?: NavConfig;
  isAdmin?: boolean;
  renovationMode?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  // Onthoudt per apparaat welke groepen zijn ingeklapt — 16 losse links in 1 zijbalk is veel.
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sidebar-collapsed-groups");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setCollapsedGroups(new Set(JSON.parse(stored)));
    } catch {
      // Genegeerd: bijv. privénavigatie zonder toegang tot localStorage.
    }
  }, []);

  function toggleGroup(groupId: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      try {
        localStorage.setItem("sidebar-collapsed-groups", JSON.stringify([...next]));
      } catch {
        // Genegeerd.
      }
      return next;
    });
  }

  const visibleGroups = computeEffectiveNavGroups(navConfig, renovationMode)
    .map((group) => ({
      ...group,
      links: group.links.filter((link) => !hiddenPages.includes(link.key)),
    }))
    .filter((group) => group.links.length > 0);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between bg-[var(--color-sidebar-bg)] px-4 py-3 text-white md:hidden print:hidden">
        <Link href={TOP_LINK.href}>
          <Logo className="h-8 w-auto" tone="onDark" />
        </Link>
        <div className="flex items-center gap-1">
          <NotificationBell reminders={reminders} />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Menu openen"
            className="rounded-lg p-2 hover:bg-white/10"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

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
        // het menu van rechts in (bij de menuknop); vanaf md staat het vast links.
        className={`print:hidden fixed inset-y-0 right-0 md:right-auto md:left-0 z-50 flex w-64 shrink-0 flex-col justify-between overflow-y-auto bg-gradient-to-b from-[#12160f] to-[#0b0e08] border-l md:border-l-0 md:border-r border-white/5 text-white transition-[transform] duration-200 md:static md:z-auto md:w-60 md:[transform:none] ${
          open ? "[transform:none]" : "[transform:translateX(100%)]"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-6">
            <Link href={TOP_LINK.href} onClick={() => setOpen(false)}>
              <Logo className="h-8 w-auto" tone="onDark" />
            </Link>
            <div className="flex items-center gap-1">
              <NotificationBell reminders={reminders} />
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
              <span className="text-xs text-gray-400">Ctrl+K</span>
            </button>
          </div>
          <nav className="flex flex-col gap-4 px-3">
            <Link
              href={TOP_LINK.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-full px-2 py-1.5 text-sm font-medium transition ${
                pathname === TOP_LINK.href
                  ? "bg-white/[0.09] text-white ring-1 ring-inset ring-white/10"
                  : "text-gray-200 hover:bg-white/10"
              }`}
            >
              <NavIcon path={TOP_LINK.icon} color={TOP_LINK.color} active={pathname === TOP_LINK.href} />
              {TOP_LINK.label}
            </Link>
            {visibleGroups.map((group) => {
              const hasActiveLink = group.links.some((link) => link.href === pathname || link.alsoActiveOn?.includes(pathname));
              const isCollapsed = collapsedGroups.has(group.id) && !hasActiveLink;
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center gap-1 px-2 pb-1 text-xs font-semibold tracking-wide text-gray-400 uppercase hover:text-gray-200"
                  >
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      className={`shrink-0 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                    </svg>
                    {group.label}
                  </button>
                  {!isCollapsed && (
                    <div className="flex flex-col gap-1">
                      {group.links.map((link) => {
                        const active = pathname === link.href || Boolean(link.alsoActiveOn?.includes(pathname));
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className={`flex items-center gap-3 rounded-full px-2 py-1.5 text-sm transition ${
                              active ? "bg-white/[0.09] text-white ring-1 ring-inset ring-white/10" : "text-gray-200 hover:bg-white/10"
                            }`}
                          >
                            <NavIcon path={link.icon} color={link.color} active={active} />
                            {link.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1 px-3 pb-6">
          <Link
            href={MELDINGEN_LINK.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-full px-2 py-1.5 text-sm transition ${
              pathname === MELDINGEN_LINK.href ? "bg-white/10 text-white" : "text-gray-200 hover:bg-white/10"
            }`}
          >
            <NavIcon path={MELDINGEN_LINK.icon} color={MELDINGEN_LINK.color} active={pathname === MELDINGEN_LINK.href} />
            <span className="flex-1">{MELDINGEN_LINK.label}</span>
            {reminders.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--huis-accent)] px-1 text-[10px] font-semibold text-white">
                {reminders.length}
              </span>
            )}
          </Link>
          <Link
            href={EXPORT_LINK.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-full px-2 py-1.5 text-sm transition ${
              pathname.startsWith(EXPORT_LINK.href) ? "bg-white/10 text-white" : "text-gray-200 hover:bg-white/10"
            }`}
          >
            <NavIcon path={EXPORT_LINK.icon} color={EXPORT_LINK.color} active={pathname.startsWith(EXPORT_LINK.href)} />
            {EXPORT_LINK.label}
          </Link>
          <Link
            href={BEHEER_LINK.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-full px-2 py-1.5 text-sm transition ${
              pathname === BEHEER_LINK.href ? "bg-white/10 text-white" : "text-gray-200 hover:bg-white/10"
            }`}
          >
            <NavIcon path={BEHEER_LINK.icon} color={BEHEER_LINK.color} active={pathname === BEHEER_LINK.href} />
            {BEHEER_LINK.label}
          </Link>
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
