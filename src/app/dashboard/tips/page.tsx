import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Tips" };

type TipCategory = { title: string; tips: string[] };

const CATEGORIEEN: TipCategory[] = [
  {
    title: "Financieel",
    tips: [
      "Houd naast je vaste lasten altijd een buffer aan voor onvoorziene kosten tijdens de bouw of verbouwing — reken op zeker 10% extra bovenop de begroting.",
      "Vraag bij grote uitgaven altijd een gespecificeerde offerte, geen ruwe schatting — dat voorkomt discussies achteraf.",
      "Check jaarlijks of je hypotheekrente nog concurrerend is; bij een rentevaste periode die afloopt kan oversluiten of aanpassen lonen.",
      "Bewaar alle facturen en betaalbewijzen van de verbouwing — sommige kosten zijn relevant voor de belastingaangifte of een toekomstige verkoop.",
    ],
  },
  {
    title: "Bouw & verbouwing",
    tips: [
      "Plan een buffer van enkele weken in bij elke fase — vrijwel elke verbouwing loopt anders dan gepland door leveringstijden of onvoorziene bevindingen.",
      "Leg afspraken met aannemers en vakmensen altijd schriftelijk vast, ook de mondelinge extra's ('meerwerk').",
      "Maak foto's van muren/leidingen vóórdat ze dichtgemaakt worden — heel handig als je later iets moet ophangen of repareren.",
      "Vraag garantiebewijzen en handleidingen van geïnstalleerde apparatuur direct op en bewaar ze op één plek.",
    ],
  },
  {
    title: "Verhuizen",
    tips: [
      "Geef je adreswijziging op tijd door: gemeente, verzekeringen, bank, abonnementen en de post (doorstuurservice).",
      "Regel de overdracht van gas/water/licht en internet minstens twee weken van tevoren — sommige providers hebben een lange installatietijd.",
      "Label verhuisdozen per kamer in plaats van per type spullen — dat maakt uitpakken op de nieuwe plek een stuk overzichtelijker.",
      "Maak een korte video- of fotoronde van de oude woning bij de sleuteloverdracht, voor de eindinspectie of borgteruggave.",
    ],
  },
  {
    title: "Onderhoud & wonen",
    tips: [
      "Zet terugkerende klusjes (cv-ketel laten checken, dakgoot schoonmaken, rookmelders testen) in Onderhoud, zodat je ze niet vergeet.",
      "Vraag na oplevering om een lijst met de gebruikte verf-, tegel- en materiaalcodes — handig bij een latere reparatie of uitbreiding.",
      "Loop na de eerste winter/zomer het huis na op tocht, vocht of scheurtjes in het pleisterwerk — nieuwbouw en verbouwingen 'zetten' vaak nog.",
      "Bewaar de contactgegevens van de vakmensen die het werk goed deden — fijn om niet opnieuw te hoeven zoeken bij het volgende klusje.",
    ],
  },
];

export default function TipsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.tips}
        color="teal"
        title="Tips"
        subtitle="Praktische tips voor huizenkopers en -bouwers, verzameld op één plek."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CATEGORIEEN.map((cat) => (
          <div key={cat.title} className="rounded-xl bg-surface p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-medium text-foreground">{cat.title}</h2>
            <ul className="flex flex-col gap-3">
              {cat.tips.map((tip, i) => (
                <li key={i} className="flex gap-2 text-sm text-muted">
                  <span aria-hidden="true" className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-nav-teal" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
