import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import ToastProvider from "@/components/ToastProvider";
import { logout } from "@/app/actions/auth";
import { requireViewer } from "@/lib/viewerSession";

export const metadata = { title: { default: "Noodmap", template: "%s | Noodmap" } };

export default async function NoodmapLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer();

  return (
    <ToastProvider>
      <div className="page-wash min-h-screen">
        <header className="border-b border-border/60 bg-background/80 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-8">
            <Link href="/noodmap" className="shrink-0">
              <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-8 w-auto rounded-md" />
            </Link>
            <p className="min-w-0 flex-1 truncate text-sm text-muted">
              Noodmap · ingelogd als <span className="font-medium text-foreground">{viewer.name}</span> (alleen lezen)
            </p>
            <ThemeToggle className="text-muted hover:bg-black/5" />
            <form action={logout}>
              <button type="submit" className="rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-black/5">
                Uitloggen
              </button>
            </form>
          </div>
        </header>
        <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 sm:px-8">{children}</main>
      </div>
    </ToastProvider>
  );
}
