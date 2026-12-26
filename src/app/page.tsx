import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteContent } from "@/lib/siteContent";
import { NAV_ICON_PATHS, NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import ProductPreview from "@/components/landing/ProductPreview";
import Logo from "@/components/Logo";

const HIGHLIGHTS: { icon: string; color: NavColor; title: string; text: string }[] = [
  {
    icon: NAV_ICON_PATHS.budget,
    color: "accent",
    title: "Vast budget in je eigen hoofdposten",
    text: "Inkomen en vaste lasten per maand, met hoofdposten die je zelf indeelt en een overzicht dat meteen klopt.",
  },
  {
    icon: NAV_ICON_PATHS.bank,
    color: "accent",
    title: "Bankafschriften en terugblik",
    text: "Lees je afschrift in en zie per maand en per jaar wat je écht uitgaf, naast wat je had gepland.",
  },
  {
    icon: NAV_ICON_PATHS.onvoorzien,
    color: "accent",
    title: "Bonnetje scannen",
    text: "Maak een foto: bedrag, datum en winkel worden voor je ingevuld. Handmatig kan altijd nog.",
  },
  {
    icon: NAV_ICON_PATHS.vakmensen,
    color: "plum",
    title: "Samen met je partner",
    text: "Eén huishouden voor twee personen, met een eerlijke kostenverdeler en afrekenen op één knop.",
  },
  {
    icon: NAV_ICON_PATHS.agenda,
    color: "blue",
    title: "Gedeelde agenda",
    text: "Afspraken voor jullie samen of voor één van jullie, te koppelen met iCloud, Google Agenda en Outlook.",
  },
  {
    icon: NAV_ICON_PATHS.kinderen,
    color: "gold",
    title: "Een eigen plek voor kinderen",
    text: "Zakgeld, sparen, bijbaan en verjaardagen in een speelse omgeving, met jullie als ouders erbij.",
  },
  {
    icon: NAV_ICON_PATHS.rekenhulp,
    color: "accent",
    title: "Wat is normaal?",
    text: "Weet je of je te veel of te weinig begroot? Vergelijk met gangbare bedragen voor jouw gezin en woning.",
  },
  {
    icon: NAV_ICON_PATHS.onderhoud,
    color: "gold",
    title: "Huis, onderhoud en documenten",
    text: "Onderhoud, vakmensen, foto's en belangrijke papieren bij elkaar, met herinneringen op tijd.",
  },
];

const PROMISES = [
  { icon: NAV_ICON_PATHS.documenten, title: "Besloten", text: "Alleen toegankelijk op uitnodiging." },
  { icon: NAV_ICON_PATHS.beheer, title: "Afgeschermd", text: "Jouw gegevens zijn alleen voor jou en je huishouden." },
  { icon: NAV_ICON_PATHS.sparen, title: "Zonder gedoe", text: "Geen advertenties en geen koppeling met je bank." },
];

function Icon({ path, className = "" }: { path: string; className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  const content = await getSiteContent();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5 sm:px-10">
          <Logo className="h-9 w-auto" priority />
          <nav className="flex items-center gap-3 text-sm">
            <ThemeToggle className="text-muted hover:bg-black/5" />
            <Link
              href="/login"
              className="rounded-full bg-[var(--huis-accent)] px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[var(--huis-accent-dark)]"
            >
              Inloggen
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full opacity-60 blur-3xl"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-accent) 30%, transparent), transparent 70%)" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-[-8%] h-[380px] w-[380px] rounded-full opacity-50 blur-3xl"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-nav-gold) 35%, transparent), transparent 70%)" }}
          />

          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-12 sm:px-10 sm:pt-20 lg:grid-cols-[1.05fr_1fr]">
            <div className="fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-[var(--huis-accent-dark)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--huis-accent)]" />
                Voor je huis en huishouden
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--huis-donker)] sm:text-5xl lg:text-6xl">
                {content.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{content.heroSubtitle}</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/login"
                  className="rounded-full bg-gradient-to-b from-accent to-accent-dark px-7 py-3 text-base font-medium text-white shadow-md transition hover:shadow-lg hover:brightness-105"
                >
                  Inloggen
                </Link>
                <p className="text-sm text-muted">Stekkie is alleen toegankelijk op uitnodiging. Ken je iemand die Stekkie gebruikt? Vraag om een uitnodiging.</p>
              </div>
            </div>

            <div className="fade-up relative" style={{ animationDelay: "120ms" }}>
              <div className="relative h-72 overflow-hidden rounded-3xl shadow-xl ring-1 ring-black/5 sm:h-[420px]">
                <Image
                  src={content.heroImageUrl ?? "/huis-impressie.jpg"}
                  alt="Impressie van een huis"
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 520px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
              </div>
              <ProductPreview className="relative z-10 mx-auto -mt-16 w-[88%] sm:absolute sm:-bottom-10 sm:-left-8 sm:mt-0 sm:w-[62%]" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-10 sm:px-10 sm:py-14">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PROMISES.map((p) => (
              <li key={p.title} className="flex items-start gap-4 rounded-2xl p-2">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-[var(--huis-accent)]">
                  <Icon path={p.icon} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-foreground">{p.title}</span>
                  <span className="block text-sm text-muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-16 sm:px-10 sm:pb-24">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-[var(--huis-donker)] sm:text-4xl">
              Alles wat je nodig hebt, op één plek
            </h2>
            <p className="mt-3 text-base text-muted">
              Van de maandelijkse cijfers tot de kinderen, met rust en overzicht in plaats van losse lijstjes en
              spreadsheets.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((h, i) => (
              <div
                key={h.title}
                className="fade-up hover-lift rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-black/5"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${NAV_COLOR_CLASSES[h.color].badge}`}>
                  <Icon path={h.icon} />
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">{h.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{h.text}</p>
              </div>
            ))}
          </div>

          {content.featureGroups.length > 0 && (
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {content.featureGroups.map((group) => (
                <div key={group.title} className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-black/5">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{group.title}</h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className={`rounded-full px-3 py-1 text-sm font-medium ${(NAV_COLOR_CLASSES[group.color] ?? NAV_COLOR_CLASSES.accent).badge}`}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="px-6 pb-20 sm:px-10">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[var(--color-sidebar-bg)] px-8 py-14 text-center shadow-xl sm:px-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[600px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
              style={{ background: "radial-gradient(circle, var(--color-accent), transparent 70%)" }}
            />
            <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">Grip op je huishouden</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-base text-gray-300">
              Heb je een uitnodiging gekregen? Log in en begin met je overzicht.
            </p>
            <Link
              href="/login"
              className="relative mt-8 inline-block rounded-full bg-white px-8 py-3 text-base font-medium text-[var(--color-sidebar-bg)] shadow-md transition hover:bg-gray-100"
            >
              Inloggen
            </Link>
          </div>
        </section>
      </main>

      <footer className="flex flex-col items-center gap-2 border-t border-border px-6 py-8 text-center text-xs text-muted sm:px-10">
        <span className="font-medium text-foreground">Stekkie</span>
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
