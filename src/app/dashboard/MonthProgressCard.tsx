import Link from "next/link";
import Card from "@/components/ui/Card";
import { formatCurrency, monthTitle } from "@/lib/format";
import type { PlanProgress } from "@/lib/review";
import type { Allowance } from "@/lib/allowance";

export default function MonthProgressCard({
  month,
  income,
  spent,
  planned,
  progress,
  unsortedCount,
  range = null,
  allowance = null,
}: {
  month: string;
  income: number;
  spent: number;
  planned: number;
  progress: PlanProgress;
  unsortedCount: number;
  /** "20 okt t/m 19 nov" bij een eigen startdag van de maand. */
  range?: string | null;
  /** Wat je per dag nog kunt uitgeven, als er nog iets over is. */
  allowance?: Allowance | null;
}) {
  const title = monthTitle(month);
  const over = progress.remaining < 0;
  const width = Math.min(100, Math.max(0, progress.percent));

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-foreground">
            {title} tot nu toe{range ? <span className="ml-2 text-xs font-normal text-muted">({range})</span> : null}
          </h2>
          <p className="text-xs text-muted">Wat er echt binnenkwam en uitging, volgens je afschriften en je Huishoudboekje.</p>
        </div>
        <Link href={`/dashboard/terugblik?maand=${month}`} className="text-xs text-[var(--huis-accent)] hover:underline">
          Bekijk de terugblik
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-muted">Binnengekomen</p>
          <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">{formatCurrency(income)}</p>
        </div>
        <div>
          <p className="text-sm text-muted">Uitgegeven</p>
          <p className="mt-1 text-xl font-semibold text-foreground">{formatCurrency(spent)}</p>
        </div>
      </div>

      {planned > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Van je gepland maandbudget ({formatCurrency(planned)})</span>
            <span className={over ? "font-medium text-danger" : progress.ahead ? "font-medium text-yellow-600" : ""}>
              {Math.round(progress.percent)}%
            </span>
          </div>
          <div className="relative mt-1.5 h-2.5 w-full rounded-full bg-black/10">
            <div
              className={`h-2.5 rounded-full transition-all ${over ? "bg-danger" : progress.ahead ? "bg-yellow-500" : "bg-[var(--huis-groen)]"}`}
              style={{ width: `${width}%` }}
            />
            <div
              className="absolute -top-0.5 h-3.5 w-0.5 bg-foreground/60"
              style={{ left: `${progress.elapsedPercent}%` }}
              title={`De maand is voor ${Math.round(progress.elapsedPercent)}% voorbij`}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {over
              ? `${formatCurrency(-progress.remaining)} boven je plan.`
              : `Nog ${formatCurrency(progress.remaining)} over.`}{" "}
            Het streepje laat zien hoever de maand is ({Math.round(progress.elapsedPercent)}%).
          </p>
          {allowance && (
            <p className="mt-3 rounded-lg bg-black/5 px-3 py-2 text-sm text-foreground">
              Vrij te besteden: <span className="font-semibold">{formatCurrency(allowance.perDay)} per dag</span>{" "}
              <span className="text-xs text-muted">
                voor de {allowance.daysLeft === 1 ? "laatste dag" : `komende ${allowance.daysLeft} dagen`}, als je binnen je begroting wilt blijven.
              </span>
            </p>
          )}
        </div>
      )}

      {unsortedCount > 0 && (
        <p className="mt-3 text-xs text-muted">
          {unsortedCount} regel{unsortedCount === 1 ? "" : "s"} nog niet ingedeeld.{" "}
          <Link href="/dashboard/bank?filter=nieuw" className="text-[var(--huis-accent)] underline">
            Nu indelen
          </Link>
        </p>
      )}
    </Card>
  );
}
