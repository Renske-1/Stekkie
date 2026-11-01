import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS, NAV_COLOR_CLASSES, type NavColor } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { BEHEER_ICON_PATHS } from "./icons";

export const metadata = { title: "Beheer" };

type BeheerItem = { href: string; icon: string; color: NavColor; title: string; description: string };

const ITEMS: BeheerItem[] = [
  {
    href: "/dashboard/beheer/modules",
    icon: NAV_ICON_PATHS.beheer,
    color: "success",
    title: "Wat wil je gebruiken?",
    description: "Kies de onderdelen die je nodig hebt; de rest verdwijnt uit je menu.",
  },
  {
    href: "/dashboard/beheer/verbouwing",
    icon: BEHEER_ICON_PATHS.verbouwing,
    color: "gold",
    title: "Verbouwing of verhuizing",
    description: "Extra pagina's aan- of uitzetten voor wie op dit moment (ver)bouwt of verhuist.",
  },
  {
    href: "/dashboard/beheer/foto",
    icon: NAV_ICON_PATHS.fotos,
    color: "plum",
    title: "Foto op Overzicht",
    description: "Een eigen foto bovenaan je Overzicht-pagina.",
  },
  {
    href: "/dashboard/beheer/maandstart",
    icon: NAV_ICON_PATHS.agenda,
    color: "blue",
    title: "Begin van je maand",
    description: "Laat je maand beginnen op de dag dat je inkomen binnenkomt, bijvoorbeeld de 20e.",
  },
  {
    href: "/dashboard/beheer/wachtwoord",
    icon: BEHEER_ICON_PATHS.wachtwoord,
    color: "blue",
    title: "Wachtwoord",
    description: "Het wachtwoord waarmee je inlogt.",
  },
  {
    href: "/dashboard/beheer/tweestaps",
    icon: NAV_ICON_PATHS.noodmap,
    color: "success",
    title: "Tweestapsverificatie",
    description: "Naast je wachtwoord een code uit een app op je telefoon bij het inloggen.",
  },
  {
    href: "/dashboard/beheer/toegangscode",
    icon: BEHEER_ICON_PATHS.toegangscode,
    color: "gold",
    title: "Toegangscode",
    description: "Vergrendelscherm na inactiviteit en extra check bij Documenten.",
  },
  {
    href: "/dashboard/beheer/meldingsoorten",
    icon: NAV_ICON_PATHS.meldingen,
    color: "gold",
    title: "Welke meldingen",
    description: "Kies welke herinneringen je wilt krijgen en welke niet.",
  },
  {
    href: "/dashboard/beheer/pushmeldingen",
    icon: NAV_ICON_PATHS.meldingen,
    color: "teal",
    title: "Pushmeldingen",
    description: "Herinneringen ook als melding op je telefoon.",
  },
  {
    href: "/dashboard/beheer/paginas",
    icon: NAV_ICON_PATHS.beheer,
    color: "success",
    title: "Pagina's & navigatie",
    description: "Pagina's verbergen, volgorde slepen, eigen groepen maken.",
  },
];

export default async function BeheerPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("house_settings").select("is_admin").maybeSingle();

  const items = settings?.is_admin
    ? [
        ...ITEMS,
        {
          href: "/dashboard/beheer/landingspagina",
          icon: BEHEER_ICON_PATHS.landingspagina,
          color: "accent" as const,
          title: "Landingspagina",
          description: "De openbare pagina die bezoekers zien vóórdat ze inloggen.",
        },
        {
          href: "/dashboard/beheer/accounts",
          icon: BEHEER_ICON_PATHS.accounts,
          color: "teal" as const,
          title: "Accounts",
          description: "Iemand toegang geven tot Stekkie. Alleen jij kunt accounts aanmaken.",
        },
        {
          href: "/dashboard/beheer/back-ups",
          icon: BEHEER_ICON_PATHS.backups,
          color: "blue" as const,
          title: "Back-ups",
          description: "Een veiligheidskopie van alle gegevens, wekelijks automatisch.",
        },
        {
          href: "/dashboard/beheer/foutmeldingen",
          icon: BEHEER_ICON_PATHS.foutmeldingen,
          color: "accent" as const,
          title: "Foutmeldingen",
          description: "Wat er in de app misging, zonder dat iemand het hoeft te melden.",
        },
      ]
    : ITEMS;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.beheer}
        color="accent"
        title="Beheer"
        subtitle="Instellingen voor je account en de website."
      />

      {settings?.is_admin && (
        <div className="rounded-xl bg-accent/10 p-4 text-sm text-foreground">
          <p className="font-medium">Je hebt een beheerdersaccount.</p>
          <p className="mt-1 text-muted">
            Nieuwe functies test ik eerst via een aparte preview-link voordat ze voor iedereen
            live gaan. Jouw account is de enige met deze rol.
          </p>
        </div>
      )}

      <div className="rounded-xl bg-surface shadow-sm">
        {items.map((item, i) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-4 px-5 py-4 transition hover:bg-black/5 ${
              i > 0 ? "border-t border-border" : ""
            }`}
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${NAV_COLOR_CLASSES[item.color].badge}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={item.icon} />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">{item.title}</span>
              <span className="block text-xs text-muted">{item.description}</span>
            </span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}
