export type GettingStartedInput = {
  modulesChosen: boolean;
  budgetItems: number;
  bankTransactions: number;
  agendaItems: number;
  twoFactor: boolean;
  lockCode: boolean;
};

export type GettingStartedStep = { key: string; title: string; text: string; href: string; done: boolean };

/** De eerste stappen voor wie net begint, met per stap of die al gedaan is. */
export function gettingStartedSteps(input: GettingStartedInput): GettingStartedStep[] {
  return [
    {
      key: "modules",
      title: "Kies wat je wilt gebruiken",
      text: "Dan houd je alleen de onderdelen in je menu die je nodig hebt.",
      href: "/dashboard/beheer/onderdelen",
      done: input.modulesChosen,
    },
    {
      key: "budget",
      title: "Vul je vaste inkomsten en lasten in",
      text: "Dat is de basis voor alle cijfers op Overzicht.",
      href: "/dashboard/budget",
      done: input.budgetItems >= 3,
    },
    {
      key: "afschrift",
      title: "Lees je eerste bankafschrift in",
      text: "Dan zie je wat je echt uitgeeft, naast je plan. Een csv of pdf van je bank is genoeg.",
      href: "/dashboard/bank",
      done: input.bankTransactions > 0,
    },
    {
      key: "agenda",
      title: "Zet een afspraak in de agenda of koppel een agenda",
      text: "Gedeeld met je partner, en te koppelen met iCloud, Google Agenda of Outlook.",
      href: "/dashboard/agenda",
      done: input.agendaItems > 0,
    },
    {
      key: "tweestaps",
      title: "Zet tweestapsverificatie aan",
      text: "Een code uit een app op je telefoon, zodat een gestolen wachtwoord niet genoeg is.",
      href: "/dashboard/beheer/beveiliging",
      done: input.twoFactor,
    },
    {
      key: "toegangscode",
      title: "Kies een toegangscode",
      text: "Een vergrendelscherm voor als je telefoon even onbeheerd ligt.",
      href: "/dashboard/beheer/beveiliging",
      done: input.lockCode,
    },
  ];
}

export const allStepsDone = (steps: GettingStartedStep[]) => steps.every((s) => s.done);
