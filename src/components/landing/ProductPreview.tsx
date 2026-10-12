/**
 * Een verkleinde, niet-klikbare nabootsing van het Overzicht, voor op de landingspagina. Alle getallen
 * zijn voorbeeldcijfers; er komt geen echte data aan te pas.
 */
export default function ProductPreview({ className = "" }: { className?: string }) {
  const tiles = [
    { label: "Inkomen", value: "€ 4.250", tone: "text-[var(--huis-groen)]" },
    { label: "Uitgaven", value: "€ 2.980", tone: "text-foreground" },
    { label: "Overschot", value: "€ 1.270", tone: "text-[var(--huis-groen)]" },
  ];
  const legend = [
    { label: "Wonen", color: "#149a5e", value: "€ 1.150" },
    { label: "Vervoer", color: "#2f6fb0", value: "€ 720" },
    { label: "Boodschappen", color: "#d99b52", value: "€ 640" },
    { label: "Overig", color: "#9c3f7a", value: "€ 470" },
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden rounded-2xl bg-surface shadow-xl ring-1 ring-black/5 ${className}`}
    >
      <div className="flex items-center gap-1.5 border-b border-border bg-black/[0.025] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        <span className="ml-3 text-[11px] font-medium text-muted">Stekkie · Overzicht</span>
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-xl bg-black/[0.03] p-3">
              <p className="text-[10px] text-muted">{t.label}</p>
              <p className={`tabular mt-0.5 text-sm font-semibold ${t.tone}`}>{t.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-black/[0.03] p-3">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-medium text-foreground">Oktober</p>
            <p className="tabular text-[10px] text-muted">€ 1.840 van € 2.980</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10">
            <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-accent to-[#2b6f66]" />
          </div>
          <p className="mt-1.5 text-[10px] text-muted">Je ligt netjes op koers.</p>
        </div>

        <div className="flex items-center gap-4 rounded-xl bg-black/[0.03] p-3">
          <div
            className="relative h-20 w-20 shrink-0 rounded-full"
            style={{ background: "conic-gradient(#149a5e 0 39%, #2f6fb0 0 63%, #d99b52 0 85%, #9c3f7a 0 100%)" }}
          >
            <div className="absolute inset-[22%] rounded-full bg-surface" />
          </div>
          <ul className="flex min-w-0 flex-1 flex-col gap-1">
            {legend.map((l) => (
              <li key={l.label} className="flex items-center gap-2 text-[10px]">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: l.color }} />
                <span className="flex-1 truncate text-muted">{l.label}</span>
                <span className="tabular font-medium text-foreground">{l.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
