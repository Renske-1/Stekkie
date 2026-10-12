import Image from "next/image";
import ToastProvider from "@/components/ToastProvider";
import ThemeToggle from "@/components/ThemeToggle";
import { logout } from "@/app/actions/auth";
import { KID_COLOR_CLASSES, kidColor } from "@/lib/kids";
import { requireKid } from "@/lib/kidSession";
import KidNav from "./KidNav";

export const metadata = { title: { default: "Stekkie voor kids", template: "%s | Stekkie voor kids" } };

const COLOR_VAR: Record<string, string> = {
  oranje: "#fb923c",
  blauw: "#38bdf8",
  roze: "#f472b6",
  groen: "#34d399",
  paars: "#a78bfa",
  geel: "#fbbf24",
};

export default async function KindLayout({ children }: { children: React.ReactNode }) {
  const kid = await requireKid();
  const color = kidColor(kid.color);
  const colors = KID_COLOR_CLASSES[color];

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[var(--background)]" style={{ ["--kid-color" as string]: COLOR_VAR[color] }}>
        <header className={`${colors.soft} px-4 pb-3 pt-4 sm:px-8`}>
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-sm ${colors.bg}`} aria-hidden="true">
              {kid.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-bold text-foreground">Hoi {kid.name}!</p>
              <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="mt-0.5 h-5 w-auto rounded" />
            </div>
            <ThemeToggle />
            <form action={logout}>
              <button type="submit" className="rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-black/5">
                Uitloggen
              </button>
            </form>
          </div>
          <KidNav color={color} />
        </header>
        <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </ToastProvider>
  );
}
