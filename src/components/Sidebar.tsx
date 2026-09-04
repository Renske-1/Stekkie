"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";
import type { Reminder } from "@/lib/notifications";

function NavIcon({ path }: { path: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const ICON_PATHS = {
  overzicht: "M4 11l8-7 8 7M6 10v9h5v-5h2v5h5v-9",
  budget: "M3 6h18v13H3zM3 10h18M17 14a1 1 0 1 0 0.01 0",
  extraInkomsten: "M4 16l6-6 4 4 6-7M15 7h5v5",
  kosten: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  eenmaligeKosten: "M7 3h7l4 4v14H7zM14 3v4h4",
  schenkingen: "M4 9h16v11H4zM4 9h16v4H4zM12 9v11M7.5 9C6 6 9 5.5 12 9c3-3.5 6-3 4.5 0h-9z",
  spaardoelen: "M5 21V4M5 5h13l-3 4 3 4H5",
  spaarpotjes: "M9 3h6v3.5l2.5 2A5 5 0 0 1 19 12v7H5v-7a5 5 0 0 1 1.5-3.5L9 6.5zM10 13.5h4",
  planning: "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4",
  aankopen: "M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2",
  fotos: "M3 4h18v16H3zM8.5 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3M3 16l5-5 4 4 3-3 6 6",
  documenten: "M3 6h6l2 2h10v11H3z",
  inspiratie: "M9 18h6M10 21h4M7 10a5 5 0 1 1 10 0c0 2-1 3-2 4-.5.5-1 1-1 2H10c0-1-.5-1.5-1-2-1-1-2-2-2-4z",
  exporteren: "M12 4v11M7 11l5 5 5-5M5 20h14",
};

const topLink = { href: "/dashboard", label: "Overzicht", icon: ICON_PATHS.overzicht };

const groups = [
  {
    label: "Financieel",
    links: [
      { href: "/dashboard/budget", label: "Vast budget", icon: ICON_PATHS.budget },
      { href: "/dashboard/extra-inkomsten", label: "Extra inkomsten", icon: ICON_PATHS.extraInkomsten },
      { href: "/dashboard/kosten", label: "Gemaakte kosten", icon: ICON_PATHS.kosten },
      { href: "/dashboard/eenmalige-kosten", label: "Eenmalige kosten", icon: ICON_PATHS.eenmaligeKosten },
      { href: "/dashboard/schenkingen", label: "Schenkingen", icon: ICON_PATHS.schenkingen },
      { href: "/dashboard/spaardoelen", label: "Spaardoelen", icon: ICON_PATHS.spaardoelen },
      { href: "/dashboard/spaarpotjes", label: "Spaarpotjes", icon: ICON_PATHS.spaarpotjes },
    ],
  },
  {
    label: "Huis",
    links: [
      { href: "/dashboard/planning", label: "Planning", icon: ICON_PATHS.planning },
      { href: "/dashboard/aankopen", label: "Aankopen", icon: ICON_PATHS.aankopen },
      { href: "/dashboard/fotos", label: "Bouwfoto's", icon: ICON_PATHS.fotos },
      { href: "/dashboard/documenten", label: "Documenten", icon: ICON_PATHS.documenten },
      { href: "/dashboard/inspiratie", label: "Inspiratie", icon: ICON_PATHS.inspiratie },
    ],
  },
];

export default function Sidebar({ reminders = [] }: { reminders?: Reminder[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between bg-[var(--color-sidebar-bg)] px-4 py-3 text-white md:hidden">
        <span className="text-lg font-semibold">Mijn huisje</span>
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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 -translate-x-full flex-col justify-between overflow-y-auto bg-[var(--color-sidebar-bg)] text-white transition-transform duration-200 md:static md:z-auto md:w-56 md:translate-x-0 ${
          open ? "translate-x-0" : ""
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-6">
            <span className="text-lg font-semibold">Mijn huisje</span>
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
          <div className="px-3 pb-4">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new Event("mijnhuisje:open-search"));
              }}
              className="flex w-full items-center justify-between rounded-lg bg-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/20"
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
              href={topLink.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname === topLink.href
                  ? "bg-accent text-white"
                  : "text-gray-200 hover:bg-white/10"
              }`}
            >
              <NavIcon path={topLink.icon} />
              {topLink.label}
            </Link>
            {groups.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-gray-400 uppercase">
                  {group.label}
                </p>
                <div className="flex flex-col gap-1">
                  {group.links.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                          active
                            ? "bg-accent text-white"
                            : "text-gray-200 hover:bg-white/10"
                        }`}
                      >
                        <NavIcon path={link.icon} />
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-1 px-3 pb-6">
          <Link
            href="/dashboard/export"
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
              pathname === "/dashboard/export" ? "bg-accent text-white" : "text-gray-200 hover:bg-white/10"
            }`}
          >
            <NavIcon path={ICON_PATHS.exporteren} />
            Exporteren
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
