export type BarGroup = { label: string; a: number; b: number };

/** Gegroepeerde staafgrafiek (twee staven per groep), met vaste kleuren voor "binnengekomen" en "uitgegeven". */
export default function BarChart({
  data,
  labelA,
  labelB,
  formatValue,
}: {
  data: BarGroup[];
  labelA: string;
  labelB: string;
  formatValue: (value: number) => string;
}) {
  const width = 360;
  const height = 150;
  const padBottom = 20;
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const slot = width / Math.max(1, data.length);
  const barWidth = Math.min(14, slot / 2.6);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${labelA} en ${labelB} per maand`} className="w-full">
        {data.map((d, i) => {
          const x = i * slot + slot / 2;
          const hA = ((height - padBottom - 4) * d.a) / max;
          const hB = ((height - padBottom - 4) * d.b) / max;
          return (
            <g key={d.label}>
              <rect x={x - barWidth - 1} y={height - padBottom - hA} width={barWidth} height={hA} rx={2} fill="var(--huis-groen)">
                <title>{`${d.label}: ${labelA} ${formatValue(d.a)}`}</title>
              </rect>
              <rect x={x + 1} y={height - padBottom - hB} width={barWidth} height={hB} rx={2} fill="var(--color-nav-gold)">
                <title>{`${d.label}: ${labelB} ${formatValue(d.b)}`}</title>
              </rect>
              <text x={x} y={height - 5} textAnchor="middle" fontSize="9" fill="currentColor" className="text-muted">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--huis-groen)]" /> {labelA}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-nav-gold)]" /> {labelB}
        </span>
      </div>
    </div>
  );
}
