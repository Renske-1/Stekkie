export type YearlyMoment = {
  key: string;
  /** Eerste dag waarop de herinnering verschijnt: [maand, dag]. */
  from: [number, number];
  /** Laatste dag waarop de herinnering nog verschijnt. */
  to: [number, number];
  message: string;
  href: string;
};

/**
 * Terugkerende momenten die voor veel Nederlandse huishoudens gelden. Het zijn algemene herinneringen, geen advies
 * over jouw situatie: kijk altijd bij de bron (Belastingdienst, Toeslagen, je verzekeraar) wat voor jou geldt.
 */
export const YEARLY_MOMENTS: YearlyMoment[] = [
  {
    key: "nieuwjaar",
    from: [1, 1],
    to: [1, 14],
    message: "Nieuw jaar: kijk of je Vast budget nog klopt met nieuwe tarieven, zoals energie, verzekeringen en abonnementen",
    href: "/dashboard/budget",
  },
  {
    key: "jaarafrekening",
    from: [1, 15],
    to: [2, 15],
    message: "Jaarafrekening van je energieleverancier: klopt je maandbedrag nog?",
    href: "/dashboard/contracten",
  },
  {
    key: "woz",
    from: [2, 1],
    to: [2, 28],
    message: "Koopwoning? Controleer de WOZ-waarde op je beschikking; bezwaar maken kan binnen 6 weken na de datum erop",
    href: "/dashboard/documenten",
  },
  {
    key: "aangifte-open",
    from: [3, 1],
    to: [3, 7],
    message: "Je kunt nu aangifte inkomstenbelasting doen; die is vaak al grotendeels voor je ingevuld",
    href: "/dashboard/documenten",
  },
  {
    key: "aangifte",
    from: [4, 3],
    to: [5, 1],
    message: "Belastingaangifte: de uiterste datum is 1 mei, tenzij je uitstel hebt aangevraagd",
    href: "/dashboard/documenten",
  },
  {
    key: "vakantiegeld",
    from: [5, 1],
    to: [5, 31],
    message: "Komt er vakantiegeld aan? Bepaal wat je opzij zet voor de zomer en voor kosten die één keer per jaar komen",
    href: "/dashboard/budget",
  },
  {
    key: "zorgverzekering",
    from: [11, 1],
    to: [12, 31],
    message: "Zorgverzekering: vergelijk je polis voor volgend jaar. Overstappen kan tot en met 31 december",
    href: "/dashboard/contracten",
  },
  {
    key: "toeslagen",
    from: [11, 15],
    to: [12, 31],
    message: "Toeslagen: klopt het verwachte inkomen voor volgend jaar nog? Wijzigingen geef je door bij Toeslagen",
    href: "/dashboard/documenten",
  },
];

const inWindow = (month: number, day: number, from: [number, number], to: [number, number]) => {
  const value = month * 100 + day;
  return value >= from[0] * 100 + from[1] && value <= to[0] * 100 + to[1];
};

/** De herinneringen die vandaag zichtbaar zijn. Het id bevat het jaar, zodat je elk jaar opnieuw een melding krijgt. */
export function yearlyMomentReminders(today: string): { id: string; message: string; href: string }[] {
  const year = today.slice(0, 4);
  const month = Number(today.slice(5, 7));
  const day = Number(today.slice(8, 10));
  return YEARLY_MOMENTS.filter((m) => inWindow(month, day, m.from, m.to)).map((m) => ({ id: `moment-${m.key}-${year}`, message: m.message, href: m.href }));
}
