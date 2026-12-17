import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";
import { getMonthStartDay } from "@/lib/monthStart";
import PageHeader from "@/components/PageHeader";
import { BEHEER_ICON_PATHS } from "./icons";

export const metadata = { title: "Instellingen" };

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
    supabase.from("house_settings").select("is_admin, renovation_mode").maybeSingle(),
    supabase.auth.mfa.listFactors(),
    getMonthStartDay(supabase),
  ]);

  const twoFactor = (factors?.totp?.length ?? 0) > 0;
  const isAdmin = Boolean(settings?.is_admin);

  // Eén korte lijst: elk onderwerp heeft één pagina, zodat je niet hoeft te zoeken onder welk kopje iets staat.
  const items: BeheerItem[] = [
    {
      href: "/dashboard/beheer/beveiliging",
      icon: NAV_ICON_PATHS.noodmap,
      color: "success",
      title: "Account en beveiliging",
      description: "Wachtwoord, tweestapsverificatie en toegangscode.",
      status: twoFactor ? { text: "Tweestaps aan", tone: "goed" } : { text: "Tweestaps uit", tone: "let-op" },
    },
    {
      href: "/dashboard/beheer/meldingen",
      icon: NAV_ICON_PATHS.meldingen,
      color: "gold",
      title: "Meldingen",
      description: "Meldingen op je telefoon, en waarover: verjaardagen, onderhoud, rekeningen en meer.",
    },
    {
      href: "/dashboard/beheer/onderdelen",
      icon: NAV_ICON_PATHS.beheer,
      color: "success",
      title: "Wat zie je in Stekkie",
      description: "Onderdelen aan of uit, ook de verbouwing, en namen van tabbladen.",
      status: settings?.renovation_mode ? { text: "Verbouwing aan", tone: "neutraal" } : undefined,
    },
    {
      href: "/dashboard/beheer/overzicht",
      icon: NAV_ICON_PATHS.overzicht,
      color: "accent",
      title: "Overzicht",
      description: "Welke blokken je op Overzicht ziet, en een eigen foto.",
    },
    {
      href: "/dashboard/beheer/maandstart",
      icon: NAV_ICON_PATHS.budget,
      color: "blue",
      title: "Begin van je maand",
      description: "Laat je maand beginnen op de dag dat je inkomen binnenkomt.",
      status: { text: startDay === 1 ? "De 1e" : `De ${startDay}e`, tone: "neutraal" },
    },
    {
      href: "/dashboard/beheer/agenda",
      icon: NAV_ICON_PATHS.agenda,
      color: "accent",
      title: "Agenda's koppelen",
      description: "Je iCloud-, Google- of Outlook-agenda in Stekkie, of Stekkie in je telefoon.",
    },
    {
      href: "/dashboard/export",
      icon: NAV_ICON_PATHS.exporteren,
      color: "accent",
      title: "Exporteren",
      description: "Je gegevens als bestand, en het jaaroverzicht voor de aangifte.",
    },
  ];

  // Alleen de beheerder ziet dit deel; de pagina's en acties zelf controleren dat ook nog eens.
  const adminSections: Section[] = [];
  if (isAdmin) {
    adminSections.push({
      title: "Beheer van de site",
      intro: "Alleen voor jou als beheerder: wie erin mag, back-ups en wat bezoekers zien.",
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
        title="Instellingen"
        subtitle="Alles wat je kunt instellen, elk onderwerp op één pagina."
      />

      <ItemList items={items} />
      {adminSections.length > 0 && (
        <Part title="Beheer" intro="Alleen zichtbaar voor de beheerder van Stekkie." sections={adminSections} />
      )}
    </div>
  );
}

function ItemList({ items }: { items: BeheerItem[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-surface shadow-sm">
      {items.map((item, i) => (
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
            <span className="block text-sm font-medium text-foreground">{item.title}</span>
            <span className="block text-xs text-muted">{item.description}</span>
          </span>
          {item.status && <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CLASS[item.status.tone]}`}>{item.status.text}</span>}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      ))}
    </div>
  );
}

function Part({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby={`deel-${title}`}>
      <div className="border-b border-border pb-2">
        <h2 id={`deel-${title}`} className="text-lg font-semibold text-foreground">
          {title}
        </h2>
        <p className="text-sm text-muted">{intro}</p>
      </div>
      {sections.map((section) => (
        <ItemList key={section.title} items={section.items} />
      ))}
    </section>
  );
}
