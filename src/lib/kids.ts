import { addDays, daysBetween } from "./format";

export type KidTxKind = "zakgeld" | "bijbaan" | "cadeau" | "uitgave" | "correctie";
export type KidTxStatus = "in_afwachting" | "goedgekeurd" | "afgewezen";

export type KidTransaction = {
  id: string;
  kid_id: string;
  date: string;
  amount: number;
  kind: KidTxKind;
  note: string | null;
  hours: number | null;
  status: KidTxStatus;
};

export type KidDeposit = { id: string; kid_id: string; goal_id: string; date: string; amount: number };

export type KidGoalStatus = "voorstel" | "actief" | "gekocht" | "afgewezen";

export type KidGoal = {
  id: string;
  kid_id: string;
  name: string;
  emoji: string;
  target_amount: number;
  needed_by: string | null;
  needs: string | null;
  status: KidGoalStatus;
};

export const KID_TX_LABEL: Record<KidTxKind, string> = {
  zakgeld: "Zakgeld",
  bijbaan: "Bijbaan",
  cadeau: "Cadeau of gekregen",
  uitgave: "Uitgave",
  correctie: "Correctie",
};

export const KID_COLORS = ["oranje", "blauw", "roze", "groen", "paars", "geel"] as const;
export type KidColor = (typeof KID_COLORS)[number];

export const KID_EMOJIS = ["🦊", "🐼", "🦁", "🐸", "🐙", "🦄", "🐯", "🐧", "🐨", "🦖", "🚀", "⚽"];

/** Statische classnamen per kleur (Tailwind kan geen dynamisch samengestelde classnamen compileren). */
export const KID_COLOR_CLASSES: Record<KidColor, { bg: string; soft: string; text: string }> = {
  oranje: { bg: "bg-orange-400", soft: "bg-orange-100 dark:bg-orange-400/20", text: "text-orange-600 dark:text-orange-300" },
  blauw: { bg: "bg-sky-400", soft: "bg-sky-100 dark:bg-sky-400/20", text: "text-sky-600 dark:text-sky-300" },
  roze: { bg: "bg-pink-400", soft: "bg-pink-100 dark:bg-pink-400/20", text: "text-pink-600 dark:text-pink-300" },
  groen: { bg: "bg-emerald-400", soft: "bg-emerald-100 dark:bg-emerald-400/20", text: "text-emerald-600 dark:text-emerald-300" },
  paars: { bg: "bg-violet-400", soft: "bg-violet-100 dark:bg-violet-400/20", text: "text-violet-600 dark:text-violet-300" },
  geel: { bg: "bg-amber-400", soft: "bg-amber-100 dark:bg-amber-400/20", text: "text-amber-600 dark:text-amber-300" },
};

export function kidColor(color: string | null | undefined): KidColor {
  return (KID_COLORS as readonly string[]).includes(color ?? "") ? (color as KidColor) : "oranje";
}

/** Rondt af op hele centen, zodat optellen van bedragen geen 0,1+0,2-achtige afwijkingen oplevert. */
export function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

// ---------------------------------------------------------------- gebruikersnaam

const USERNAME = /^[a-z0-9][a-z0-9._-]{2,19}$/;

export function normalizeUsername(raw: string): { ok: true; username: string } | { ok: false; reason: string } {
  const username = raw.trim().toLowerCase();
  if (!USERNAME.test(username)) {
    return {
      ok: false,
      reason: "Een gebruikersnaam heeft 3 tot 20 tekens: kleine letters, cijfers, punt, streepje of underscore (geen spaties).",
    };
  }
  return { ok: true, username };
}

/**
 * Het kind logt in met een gebruikersnaam; achter de schermen heeft het account een e-mailadres dat nooit
 * gebruikt wordt (er wordt niets gemaild). Geeft de adressen die we proberen, in volgorde.
 */
export function kidEmailCandidates(username: string): string[] {
  return [`${username}@kind.stekkie.example.com`, `${username}@kind.onsstekkie.vercel.app`];
}

// ---------------------------------------------------------------- saldo

/** Goedgekeurd saldo: alles wat bij of af is gegaan en door de ouders is geaccepteerd. */
export function approvedBalance(transactions: Pick<KidTransaction, "amount" | "status">[]) {
  return roundMoney(transactions.filter((t) => t.status === "goedgekeurd").reduce((sum, t) => sum + Number(t.amount), 0));
}

/** Bedrag dat nog op goedkeuring van de ouders wacht (alleen bijverdiensten en cadeaus). */
export function pendingIncome(transactions: Pick<KidTransaction, "amount" | "status">[]) {
  return roundMoney(transactions.filter((t) => t.status === "in_afwachting").reduce((sum, t) => sum + Number(t.amount), 0));
}

export function totalSaved(deposits: Pick<KidDeposit, "amount">[]) {
  return roundMoney(deposits.reduce((sum, d) => sum + Number(d.amount), 0));
}

export function goalSaved(deposits: Pick<KidDeposit, "goal_id" | "amount">[], goalId: string) {
  return roundMoney(deposits.filter((d) => d.goal_id === goalId).reduce((sum, d) => sum + Number(d.amount), 0));
}

/** Vrij geld: saldo min wat in spaarpotjes zit. Dit mag het kind uitgeven of in een potje stoppen. */
export function freeBalance(
  transactions: Pick<KidTransaction, "amount" | "status">[],
  deposits: Pick<KidDeposit, "amount">[],
) {
  return roundMoney(approvedBalance(transactions) - totalSaved(deposits));
}

/** Bedrag van een bijbaan: uren x uurloon, of een vast bedrag. */
export function jobAmount(input: { hours: number | null; rate: number | null; amount: number | null }) {
  if (input.hours && input.rate) return roundMoney(input.hours * input.rate);
  return input.amount ? roundMoney(input.amount) : 0;
}

// ---------------------------------------------------------------- spaardoelen

export type GoalProgress = {
  pct: number;
  remaining: number;
  reached: boolean;
  daysLeft: number | null;
  overdue: boolean;
  perWeek: number | null;
  perMonth: number | null;
};

/** Hoe ver een kind is met een doel en hoeveel het per week/maand moet sparen om op tijd te zijn. */
export function goalProgress(target: number, saved: number, neededBy: string | null, today: string): GoalProgress {
  const remaining = Math.max(0, roundMoney(target - saved));
  const reached = remaining === 0;
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  if (!neededBy) return { pct, remaining, reached, daysLeft: null, overdue: false, perWeek: null, perMonth: null };

  const daysLeft = daysBetween(today, neededBy);
  const overdue = daysLeft < 0 && !reached;
  if (reached || daysLeft <= 0) return { pct, remaining, reached, daysLeft, overdue, perWeek: null, perMonth: null };

  return {
    pct,
    remaining,
    reached,
    daysLeft,
    overdue,
    perWeek: roundMoney(remaining / Math.max(1, daysLeft / 7)),
    perMonth: roundMoney(remaining / Math.max(1, daysLeft / 30.4375)),
  };
}

// ---------------------------------------------------------------- verjaardagen

function isLeap(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** De eerstvolgende verjaardag (vandaag telt mee), met leeftijd die iemand dan wordt als het geboortejaar bekend is. */
export function nextBirthday(
  b: { month: number; day: number; year: number | null },
  today: string,
): { date: string; daysUntil: number; turning: number | null } {
  const thisYear = Number(today.slice(0, 4));
  const dateIn = (year: number) => {
    const day = b.month === 2 && b.day === 29 && !isLeap(year) ? 28 : b.day;
    return `${year}-${pad(b.month)}-${pad(day)}`;
  };
  let year = thisYear;
  let date = dateIn(year);
  if (date < today) {
    year += 1;
    date = dateIn(year);
  }
  return { date, daysUntil: daysBetween(today, date), turning: b.year ? year - b.year : null };
}

// ---------------------------------------------------------------- abonnementen

export type SubscriptionPeriod = "week" | "maand" | "jaar";

export const PERIOD_LABEL: Record<SubscriptionPeriod, string> = { week: "per week", maand: "per maand", jaar: "per jaar" };

export function monthlyCost(amount: number, period: SubscriptionPeriod) {
  if (period === "week") return roundMoney((amount * 52) / 12);
  if (period === "jaar") return roundMoney(amount / 12);
  return roundMoney(amount);
}

export function subscriptionsMonthly(items: { amount: number; period: SubscriptionPeriod }[]) {
  return roundMoney(items.reduce((sum, s) => sum + monthlyCost(Number(s.amount), s.period), 0));
}

// ---------------------------------------------------------------- zakgeld

function addOneMonth(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const target = new Date(Date.UTC(y, m, Math.min(d, lastDay)));
  return target.toISOString().slice(0, 10);
}

export type AllowanceStatus = { due: boolean; nextDate: string | null };

/** Is het weer tijd voor zakgeld? Zonder ingesteld bedrag nooit; zonder eerdere uitbetaling meteen. */
export function allowanceStatus(
  amount: number | null,
  period: "week" | "maand",
  lastPaidDate: string | null,
  today: string,
): AllowanceStatus {
  if (!amount) return { due: false, nextDate: null };
  if (!lastPaidDate) return { due: true, nextDate: today };
  const nextDate = period === "week" ? addDays(lastPaidDate, 7) : addOneMonth(lastPaidDate);
  return { due: nextDate <= today, nextDate };
}
