type Point = { label: string; value: number };

export default function LineChart({
  data,
  height = 140,
  formatValue = (v) => String(Math.round(v)),
}: {
  data: Point[];
  height?: number;
  formatValue?: (value: number) => string;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">Nog geen gegevens.</p>;
  }

  const width = Math.max(240, data.length * 56);
  const padding = 10;
  const values = data.map((d) => d.value);
  const min = Math.min(0, ...values);
  const max = Math.max(...values, min + 1);
  const range = max - min;
  const usableHeight = height - padding * 2;

  const points = data.map((d, i) => {
    const x = data.length === 1 ? width / 2 : padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = padding + usableHeight - ((d.value - min) / range) * usableHeight;
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L${points[points.length - 1].x},${height - padding} L${points[0].x},${height - padding} Z`;

  return (
    <div className="overflow-x-auto">
      <div style={{ width }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block">
          <path d={areaPath} fill="var(--huis-accent)" opacity={0.1} />
          <path d={linePath} fill="none" stroke="var(--huis-accent)" strokeWidth={2} />
          {points.map((p, i) => {
            const text = `${data[i].label}: ${formatValue(data[i].value)}`;
            const boxWidth = Math.max(50, text.length * 5.5 + 12);
            const above = p.y >= 30;
            const boxY = above ? p.y - 30 : p.y + 10;
            const boxX = Math.min(Math.max(p.x - boxWidth / 2, 2), width - boxWidth - 2);

            return (
              <g key={i} className="group cursor-pointer">
                <circle cx={p.x} cy={p.y} r={9} fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={6}
                  fill="none"
                  stroke="var(--huis-accent)"
                  strokeWidth={2}
                  className="opacity-0 transition-opacity group-hover:opacity-40"
                />
                <circle cx={p.x} cy={p.y} r={3} fill="var(--huis-accent)" />
                <g className="pointer-events-none opacity-0 transition-opacity group-hover:opacity-100">
                  <rect x={boxX} y={boxY} width={boxWidth} height={20} rx={4} fill="var(--color-fg)" />
                  <text
                    x={boxX + boxWidth / 2}
                    y={boxY + 14}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--color-bg)"
                  >
                    {text}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{data[0].label}</span>
          {data.length > 1 && <span>{data[data.length - 1].label}</span>}
        </div>
      </div>
    </div>
  );
}
