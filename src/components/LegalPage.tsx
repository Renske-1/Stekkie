import Link from "next/link";
import Image from "next/image";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/">
          <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-9 w-auto rounded-lg" />
        </Link>
        <Link href="/" className="text-sm text-muted hover:text-[var(--huis-accent)]">
          ← Terug naar home
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-6 pb-20 sm:px-10">
        <h1 className="mb-6 text-2xl font-semibold text-[var(--huis-donker)] sm:text-3xl">{title}</h1>
        <div className="flex flex-col gap-6 text-sm leading-relaxed text-foreground [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[var(--huis-donker)] [&_p]:text-muted [&_a]:text-[var(--huis-accent)] [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-muted [&_li]:mt-1">
          {children}
        </div>
      </main>

      <footer className="border-t border-border px-6 py-6 text-center text-xs text-muted sm:px-10">Stekkie</footer>
    </div>
  );
}
