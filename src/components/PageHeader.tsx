import { NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";

export default function PageHeader({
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
    <div className="fade-up flex items-center gap-4">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-black/5 dark:ring-white/10 ${NAV_COLOR_CLASSES[color].badge}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon} />
        </svg>
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
