import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteContent } from "@/lib/siteContent";
import { NAV_SOLID_BG } from "@/lib/navigation";
import ThemeToggle from "@/components/ThemeToggle";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  const content = await getSiteContent();
  const { signupsOpen } = content;

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} priority className="h-9 w-auto rounded-lg" />
        <nav className="flex items-center gap-4 text-sm">
          <ThemeToggle className="text-muted hover:bg-black/5" />
          <Link href="/login" className="text-muted hover:text-[var(--huis-accent)]">
            Inloggen
          </Link>
          {signupsOpen && (
            <Link
              href="/signup"
              className="shrink-0 whitespace-nowrap rounded-lg bg-[var(--huis-accent)] px-4 py-2 font-medium text-white transition hover:opacity-90"
            >
              <span className="hidden sm:inline">Gratis account maken</span>
              <span className="sm:hidden">Account maken</span>
            </Link>
          )}
        </nav>
      </header>

      <section className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 px-6 py-10 sm:px-10 sm:py-16 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-semibold text-[var(--huis-donker)] sm:text-4xl">{content.heroTitle}</h1>
          <p className="mt-4 text-muted">{content.heroSubtitle}</p>
          {signupsOpen ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="rounded-lg bg-[var(--huis-accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
              >
                Gratis account maken
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-border px-5 py-2.5 text-sm text-foreground hover:bg-surface"
              >
                Ik heb al een account
              </Link>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-start gap-3">
              <Link
                href="/login"
                className="rounded-lg bg-[var(--huis-accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
              >
                Inloggen
              </Link>
              <p className="text-xs text-muted">
                Stekkie is op dit moment alleen toegankelijk voor genodigden.{" "}
                <Link href="/signup" className="underline hover:text-[var(--huis-accent)]">
                  Uitgenodigd? Maak je account
                </Link>
              </p>
            </div>
          )}
        </div>
        <div className="relative h-56 overflow-hidden rounded-2xl shadow-sm sm:h-72">
          <Image
            src={content.heroImageUrl ?? "/huis-impressie.jpg"}
            alt="Impressie van een huis"
            fill
            priority
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 500px"
          />
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-16 sm:px-10">
        <h2 className="text-center text-sm font-semibold tracking-wide text-muted uppercase">
          Alles wat je nodig hebt
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {content.featureGroups.map((groep) => (
            <div key={groep.title} className="rounded-xl bg-surface p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-[var(--huis-donker)]">{groep.title}</h3>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
                {groep.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full ${NAV_SOLID_BG[groep.color] ?? NAV_SOLID_BG.accent}`} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {signupsOpen && (
          <div className="mt-10 flex flex-col items-center gap-3 rounded-xl bg-surface p-8 text-center shadow-sm">
            <p className="text-lg font-medium text-[var(--huis-donker)]">
              Begin vandaag nog, helemaal gratis.
            </p>
            <Link
              href="/signup"
              className="rounded-lg bg-[var(--huis-accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
            >
              Gratis account maken
            </Link>
          </div>
        )}
      </section>

      <footer className="flex flex-col items-center gap-2 border-t border-border px-6 py-6 text-center text-xs text-muted sm:px-10">
        <span>Stekkie</span>
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/privacybeleid" className="hover:text-[var(--huis-accent)]">
            Privacybeleid
          </Link>
          <Link href="/voorwaarden" className="hover:text-[var(--huis-accent)]">
            Gebruiksvoorwaarden
          </Link>
          <a href="mailto:renskeroovers7@gmail.com" className="hover:text-[var(--huis-accent)]">
            Contact
          </a>
        </nav>
      </footer>
    </div>
  );
}
