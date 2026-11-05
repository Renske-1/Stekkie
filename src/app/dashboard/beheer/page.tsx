import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";
import { getMonthStartDay } from "@/lib/monthStart";
import PageHeader from "@/components/PageHeader";
import { BEHEER_ICON_PATHS } from "./icons";

export const metadata = { title: "Beheer" };

type Status = { text: string; tone: "goed" | "let-op" | "neutraal" };
type BeheerItem = { href: string; icon: string; color: NavColor; title: string; description: string; status?: Status };
type Section = { title: string; intro: string; items: BeheerItem[] };

const STATUS_CLASS: Record<Status["tone"], string> = {
  goed: "bg-success/10 text-[var(--huis-groen)]",
  "let-op": "bg-yellow-500/10 text-yellow-700",
  neutraal: "bg-black/5 text-muted",
};

export default async function BeheerPage() {
  const supabase = await createClient();
  const [{ data: settings }, { data: factors }, startDay] = await Promise.all([
    supabase.from("house_settings").select("is_admin, lock_code_hash").maybeSingle(),
    supabase.auth.mfa.listFactors(),
    getMonthStartDay(supabase),
  ]);

  const twoFactor = (factors?.totp?.length ?? 0) > 0;
  const isAdmin = Boolean(settings?.is_admin);

  const sections: Section[] = [
    {
      title: "Beveiliging",
      intro: "Hoe je inlogt en je gegevens beschermt.",
      items: [
        {
          href: "/dashboard/beheer/tweestaps",
          icon: NAV_ICON_PATHS.noodmap,
          color: "success",
          title: "Tweestapsverificatie",
          description: "Naast je wachtwoord een code uit een app op je telefoon.",
          status: twoFactor ? { text: "Aan", tone: "goed" } : { text: "Uit", tone: "let-op" },
        },
        {
          href: "/dashboard/beheer/wachtwoord",
          icon: BEHEER_ICON_PATHS.wachtwoord,
          color: "blue",
          title: "Wachtwoord",
          description: "Het wachtwoord waarmee je inlogt.",
        },
        {
          href: "/dashboard/beheer/toegangscode",
          icon: BEHEER_ICON_PATHS.toegangscode,
          color: "gold",
          title: "Toegangscode",
          description: "Een vergrendelscherm voor als je telefoon onbeheerd ligt.",
          status: settings?.lock_code_hash ? { text: "Ingesteld", tone: "goed" } : { text: "Niet ingesteld", tone: "neutraal" },
        },
      ],
    },
    {
      title: "Mijn Stekkie",
      intro: "Maak Stekkie passend bij hoe jullie leven.",
      items: [
        {
          href: "/dashboard/beheer/modules",
          icon: NAV_ICON_PATHS.beheer,
          color: "success",
          title: "Wat wil je gebruiken?",
          description: "Kies de onderdelen die je nodig hebt, ook of je verbouwt.",
        },
        {
          href: "/dashboard/beheer/maandstart",
          icon: NAV_ICON_PATHS.agenda,
          color: "blue",
          title: "Begin van je maand",
          description: "Laat je maand beginnen op de dag dat je inkomen binnenkomt.",
          status: { text: startDay === 1 ? "De 1e" : `De ${startDay}e`, tone: "neutraal" },
        },
        {
          href: "/dashboard/beheer/overzicht",
          icon: NAV_ICON_PATHS.overzicht,
          color: "accent",
          title: "Overzicht aanpassen",
          description: "Kies welke blokken je op Overzicht ziet en in welke volgorde.",
        },
        {
          href: "/dashboard/beheer/foto",
          icon: NAV_ICON_PATHS.fotos,
          color: "plum",
          title: "Foto op Overzicht",
          description: "Een eigen foto bovenaan je Overzicht.",
        },
        {
          href: "/dashboard/beheer/paginas",
          icon: NAV_ICON_PATHS.beheer,
          color: "success",
          title: "Pagina's & navigatie",
          description: "Voor wie het precies wil: pagina's verbergen en het menu indelen.",
        },
      ],
    },
    {
      title: "Meldingen",
      intro: "Welke herinneringen je krijgt, en waar.",
      items: [
        {
          href: "/dashboard/beheer/meldingsoorten",
          icon: NAV_ICON_PATHS.meldingen,
          color: "gold",
          title: "Welke meldingen",
          description: "Kies welke soorten herinneringen je krijgt.",
        },
        {
          href: "/dashboard/beheer/pushmeldingen",
          icon: NAV_ICON_PATHS.meldingen,
          color: "teal",
          title: "Pushmeldingen",
          description: "Herinneringen ook als melding op je telefoon.",
        },
      ],
    },
  ];

  if (isAdmin) {
    sections.push({
      title: "Beheer van de site",
      intro: "Alleen voor jou als beheerder.",
      items: [
        {
          href: "/dashboard/beheer/accounts",
          icon: BEHEER_ICON_PATHS.accounts,
          color: "teal",
          title: "Accounts",
          description: "Iemand toegang geven tot Stekkie.",
        },
        {
          href: "/dashboard/beheer/back-ups",
          icon: BEHEER_ICON_PATHS.backups,
          color: "blue",
          title: "Back-ups",
          description: "Een veiligheidskopie van alle gegevens, wekelijks.",
        },
        {
          href: "/dashboard/beheer/foutmeldingen",
          icon: BEHEER_ICON_PATHS.foutmeldingen,
          color: "accent",
          title: "Foutmeldingen",
          description: "Wat er in de app misging.",
        },
        {
          href: "/dashboard/beheer/landingspagina",
          icon: BEHEER_ICON_PATHS.landingspagina,
          color: "accent",
          title: "Landingspagina",
          description: "De pagina die bezoekers zien vóór het inloggen.",
        },
      ],
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="accent"
        title="Beheer"
        subtitle="Instellingen voor je account en voor Stekkie, bij elkaar per onderwerp."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {sections.map((section) => (
          <section key={section.title} className="flex flex-col gap-3" aria-labelledby={`beheer-${section.title}`}>
            <div className="px-1">
              <h2 id={`beheer-${section.title}`} className="text-sm font-semibold text-foreground">
                {section.title}
              </h2>
              <p className="text-xs text-muted">{section.intro}</p>
            </div>
            <div className="overflow-hidden rounded-xl bg-surface shadow-sm">
              {section.items.map((item, i) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 transition hover:bg-black/5 ${i > 0 ? "border-t border-border" : ""}`}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${NAV_COLOR_CLASSES[item.color].badge}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={item.icon} />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{item.title}</span>
                    <span className="block truncate text-xs text-muted">{item.description}</span>
                  </span>
                  {item.status && <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CLASS[item.status.tone]}`}>{item.status.text}</span>}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
