import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import ProductPreview from "@/components/landing/ProductPreview";

/** Gezamenlijke lijst voor inloggen, wachtwoord vergeten en nieuw wachtwoord: merkpaneel links, formulier rechts. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--color-sidebar-bg)] p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-50 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--color-accent), transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-[360px] w-[360px] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--color-nav-gold), transparent 70%)" }}
        />

        <Link href="/" className="relative w-fit">
          <Image src="/logo.png" alt="Stekkie" width={140} height={45} priority className="h-10 w-auto rounded-lg" />
        </Link>

        <div className="relative">
          <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">Grip op je huis en huishouden.</h2>
          <p className="mt-4 max-w-md text-base text-gray-300">
            Budget, kosten, sparen, agenda en de kinderen bij elkaar, rustig en overzichtelijk.
          </p>
          <ProductPreview className="mt-10 w-full max-w-sm -rotate-1 shadow-2xl" />
        </div>

        <p className="relative text-xs text-gray-400">Stekkie is alleen toegankelijk op uitnodiging.</p>
      </aside>

      <main className="page-wash relative flex items-center justify-center px-6 py-12">
        <ThemeToggle className="absolute right-4 top-4 text-muted hover:bg-black/5" />
        <div className="fade-up w-full max-w-sm">
          <Link href="/" className="mb-8 block w-fit lg:hidden">
            <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-10 w-auto rounded-lg" />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
