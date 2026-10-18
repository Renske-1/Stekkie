import { daysBetween } from "./format";

const dayFormat = new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** "Vandaag", "Morgen", "Overmorgen" of bijvoorbeeld "za 25 okt". */
export function relativeDay(date: string, today: string) {
  const diff = daysBetween(today, date);
  if (diff === 0) return "Vandaag";
  if (diff === 1) return "Morgen";
  if (diff === 2) return "Overmorgen";
  return dayFormat.format(new Date(`${date}T00:00:00Z`)).replace(".", "");
}
