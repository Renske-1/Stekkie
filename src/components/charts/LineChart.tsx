type Point = { label: string; value: number };

export default function LineChart({ data, height = 140 }: { data: Point[]; height?: number }) {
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
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3} fill="var(--huis-accent)" />
          ))}
        </svg>
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{data[0].label}</span>
          {data.length > 1 && <span>{data[data.length - 1].label}</span>}
        </div>
      </div>
    </div>
  );
}
