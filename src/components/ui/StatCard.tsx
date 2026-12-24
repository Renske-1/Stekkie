import Card from "./Card";

export type StatTone = "positive" | "negative" | "neutral" | "muted";

// Eén vaste kleurregel voor alle bedragen: groen is goed (binnengekomen, betaald, overschot),
// rood is een tekort of iets openstaands, grijs is bijzaak, en gewone bedragen blijven neutraal.
const TONE_CLASS: Record<StatTone, string> = {
  positive: "text-[var(--huis-groen)]",
  negative: "text-danger",
  neutral: "text-foreground",
  muted: "text-muted",
};

export default function StatCard({
  label,
  value,
  tone = "neutral",
  hint,
}: {
  label: string;
  value: string;
  tone?: StatTone;
  hint?: React.ReactNode;
}) {
  return (
    <Card className="hover-lift fade-up">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className={`tabular mt-1.5 text-2xl font-semibold tracking-tight ${TONE_CLASS[tone]}`}>{value}</p>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  );
}

const COLUMNS: Record<2 | 3 | 4 | 5, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
};

/** `compact`: op een telefoon twee kaarten naast elkaar, met een kleiner bedrag. */
export function StatGrid({ columns, compact = false, children }: { columns: 2 | 3 | 4 | 5; compact?: boolean; children: React.ReactNode }) {
  return <div className={`grid ${compact ? "grid-cols-2 gap-2 max-sm:[&_.tabular]:text-lg sm:gap-4" : "grid-cols-1 gap-4"} ${COLUMNS[columns]}`}>{children}</div>;
}
