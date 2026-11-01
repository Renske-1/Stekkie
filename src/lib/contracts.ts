import { addDays, daysBetween } from "./format";

export const CONTRACT_CATEGORIES: Record<string, string> = {
  energie: "Energie",
  internet: "Internet en tv",
  telefoon: "Telefoon",
  verzekering: "Verzekering",
  abonnement: "Abonnement",
  garantie: "Garantie",
  lening: "Hypotheek of lening",
  overig: "Overig",
};

export type Contract = {
  id: string;
  name: string;
  provider: string | null;
  category: string;
  monthly_cost: number | null;
  end_date: string | null;
  notice_days: number;
  auto_renews: boolean;
  notes: string | null;
  receipt_path?: string | null;
};

/**
 * - "geen-datum": nog geen einddatum ingevuld;
 * - "verstreken": de einddatum is al geweest, dus pas de datum aan;
 * - "gemist": de opzegtermijn is voorbij en het contract loopt nog; opzeggen kan niet meer;
 * - "nu": opzeggen moet binnen 30 dagen;
 * - "binnenkort": binnen 90 dagen;
 * - "later": verder weg.
 */
export type ContractLevel = "geen-datum" | "verstreken" | "gemist" | "nu" | "binnenkort" | "later";

export type ContractStatus = {
  level: ContractLevel;
  /** De laatste dag waarop je kunt opzeggen (einddatum min de opzegtermijn). */
  deadline: string | null;
  daysToDeadline: number | null;
  daysToEnd: number | null;
};

export function contractStatus(contract: Pick<Contract, "end_date" | "notice_days">, today: string): ContractStatus {
  if (!contract.end_date) return { level: "geen-datum", deadline: null, daysToDeadline: null, daysToEnd: null };

  const deadline = addDays(contract.end_date, -contract.notice_days);
  const daysToDeadline = daysBetween(today, deadline);
  const daysToEnd = daysBetween(today, contract.end_date);

  const level: ContractLevel =
    daysToEnd < 0 ? "verstreken" : daysToDeadline < 0 ? "gemist" : daysToDeadline <= 30 ? "nu" : daysToDeadline <= 90 ? "binnenkort" : "later";
  return { level, deadline, daysToDeadline, daysToEnd };
}

const ORDER: Record<ContractLevel, number> = { nu: 0, binnenkort: 1, later: 2, gemist: 3, verstreken: 4, "geen-datum": 5 };

/** Wat het eerst aandacht nodig heeft bovenaan, daarna op de datum waarop je moet opzeggen. */
export function sortContracts<T extends Contract>(contracts: T[], today: string): T[] {
  return [...contracts].sort((a, b) => {
    const sa = contractStatus(a, today);
    const sb = contractStatus(b, today);
    return ORDER[sa.level] - ORDER[sb.level] || (sa.deadline ?? "9999").localeCompare(sb.deadline ?? "9999") || a.name.localeCompare(b.name);
  });
}

/** Het bedrag per maand van alle contracten samen. */
export const totalMonthlyCost = (contracts: Pick<Contract, "monthly_cost">[]) => contracts.reduce((sum, c) => sum + (c.monthly_cost ?? 0), 0);

const fmt = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", timeZone: "UTC" });
const dayLabel = (date: string) => fmt.format(new Date(`${date}T00:00:00Z`));

/**
 * Herinneringen voor contracten waarvan de opzegtermijn bijna afloopt (binnen 45 dagen). Het id bevat een fase, zodat
 * je opnieuw een melding krijgt als het dichterbij komt (nog 21 dagen, nog 7 dagen).
 */
export function contractReminders(contracts: Contract[], today: string): { id: string; message: string; href: string }[] {
  const reminders: { id: string; message: string; href: string }[] = [];
  for (const c of contracts) {
    const status = contractStatus(c, today);
    if (status.daysToDeadline === null || status.daysToDeadline < 0 || status.daysToDeadline > 45 || status.daysToEnd! < 0) continue;

    const phase = status.daysToDeadline <= 7 ? 7 : status.daysToDeadline <= 21 ? 21 : 45;
    const when =
      status.daysToDeadline === 0 ? "vandaag" : `uiterlijk ${dayLabel(status.deadline!)} (nog ${status.daysToDeadline} ${status.daysToDeadline === 1 ? "dag" : "dagen"})`;
    reminders.push({
      id: `contract-${c.id}-${c.end_date}-${phase}`,
      message:
        c.category === "garantie"
          ? `Garantie: ${c.name} loopt ${status.daysToDeadline === 0 ? "vandaag" : `op ${dayLabel(status.deadline!)} (nog ${status.daysToDeadline} ${status.daysToDeadline === 1 ? "dag" : "dagen"})`} af. Mankeert er iets, meld het dan nu`
          : `Contract: ${c.name} kun je ${when} opzeggen of vergelijken`,
      href: "/dashboard/contracten",
    });
  }
  return reminders;
}
