"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KID_COLOR_CLASSES, kidColor } from "@/lib/kids";

const LINKS = [
  { href: "/kind", label: "Start", emoji: "🏠" },
  { href: "/kind/zakgeld", label: "Zakgeld", emoji: "💰" },
  { href: "/kind/bijbaan", label: "Bijbaan", emoji: "🧹" },
  { href: "/kind/sparen", label: "Sparen", emoji: "🐷" },
  { href: "/kind/verjaardagen", label: "Verjaardagen", emoji: "🎂" },
  { href: "/kind/abonnementen", label: "Abonnementen", emoji: "📱" },
  { href: "/kind/agenda", label: "Agenda", emoji: "📅" },
];

export default function KidNav({ color }: { color: string }) {
  const pathname = usePathname();
  const colors = KID_COLOR_CLASSES[kidColor(color)];

  return (
    <nav aria-label="Menu" className="mx-auto mt-3 max-w-3xl">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {LINKS.map((link) => {
          const active = link.href === "/kind" ? pathname === "/kind" : pathname.startsWith(link.href);
          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                  active ? `${colors.bg} text-white shadow-sm` : "bg-surface text-foreground hover:bg-black/5"
                }`}
              >
                <span aria-hidden="true">{link.emoji}</span>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
