import Link from "next/link";
import { NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";

export default function BeheerSubpageHeader({
  icon,
  color,
  title,
  subtitle,
}: {
  icon: string;
  color: NavColor;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Link href="/dashboard/beheer" className="flex w-fit items-center gap-1 text-sm text-muted hover:text-[var(--huis-accent)]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Instellingen
      </Link>
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${NAV_COLOR_CLASSES[color].badge}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={icon} />
          </svg>
        </span>
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
