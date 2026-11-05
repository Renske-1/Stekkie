import { formatCurrency } from "@/lib/format";
import type { MoversResult } from "@/lib/insightsData";
import type { Mover } from "@/lib/insights";

function Row({ m }: { m: Mover }) {
  const up = m.diff > 0;
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="min-w-0 truncate text-foreground">{m.label}</span>
      <span className="shrink-0 text-xs text-muted">
        {formatCurrency(m.current)} <span className="text-muted">tegenover gemiddeld {formatCurrency(m.average)}</span>{" "}
        <span className={`font-medium ${up ? "text-danger" : "text-[var(--huis-groen)]"}`}>
          {up ? "+" : "−"}
          {Math.round(Math.abs(m.pct))}%
        </span>
      </span>
    </li>
  );
}

/** Wat deze periode opvalt: welke hoofdposten flink hoger of lager waren dan gemiddeld. */
export default function InsightsCard({ movers }: { movers: MoversResult }) {
  const nothing = movers.up.length === 0 && movers.down.length === 0;
  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="opvallend">
      <h2 id="opvallend" className="text-sm font-medium text-foreground">
        Wat valt op?
      </h2>
      <p className="mt-1 text-xs text-muted">
        Vergeleken met het gemiddelde van de {movers.comparedWith === 1 ? "periode" : `${movers.comparedWith} periodes`} ervoor.
      </p>
      {movers.comparedWith < 2 ? (
        <p className="mt-3 text-sm text-muted">Hiervoor zijn minstens twee eerdere periodes met ingelezen afschriften nodig.</p>
      ) : nothing ? (
        <p className="mt-3 text-sm text-foreground">Niets bijzonders: je uitgaven lagen dicht bij je gemiddelde.</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {movers.up.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Hoger dan gemiddeld</h3>
              <ul className="flex flex-col gap-2">
                {movers.up.map((m) => (
                  <Row key={m.label} m={m} />
                ))}
              </ul>
            </div>
          )}
          {movers.down.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Lager dan gemiddeld</h3>
              <ul className="flex flex-col gap-2">
                {movers.down.map((m) => (
                  <Row key={m.label} m={m} />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
