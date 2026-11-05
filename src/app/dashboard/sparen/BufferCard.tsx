import { formatCurrency } from "@/lib/format";
import { bufferVerdict, type BufferVerdict } from "@/lib/buffer";

const TEXT: Record<BufferVerdict, { label: string; className: string; advice: string }> = {
  geen: { label: "Nog geen buffer", className: "text-danger", advice: "Begin klein: zelfs een maand aan vaste lasten opzij geeft rust." },
  dun: { label: "Dunne buffer", className: "text-danger", advice: "Streef eerst naar één maand aan vaste lasten, daarna naar drie." },
  opbouwen: { label: "Bezig met opbouwen", className: "text-yellow-700", advice: "De gangbare richtlijn is drie tot zes maanden aan vaste lasten." },
  goed: { label: "Goede buffer", className: "text-[var(--huis-groen)]", advice: "Dit valt binnen de gangbare richtlijn van drie tot zes maanden." },
  ruim: { label: "Ruime buffer", className: "text-[var(--huis-groen)]", advice: "Meer dan zes maanden. Misschien is er ruimte om een deel voor een doel te gebruiken." },
};

/** Hoeveel maanden aan vaste lasten je spaargeld dekt. */
export default function BufferCard({ months, savings, monthly }: { months: number; savings: number; monthly: number }) {
  const verdict = TEXT[bufferVerdict(months)];
  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm" aria-labelledby="buffer">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="buffer" className="text-sm font-medium text-foreground">
          Je buffer
        </h2>
        <span className={`text-sm font-semibold ${verdict.className}`}>{verdict.label}</span>
      </div>
      <p className="mt-2 text-sm text-foreground">
        Je spaargeld ({formatCurrency(savings)}) dekt ongeveer <span className="font-semibold">{months.toFixed(1).replace(".", ",")} maanden</span> aan vaste lasten ({formatCurrency(monthly)} per maand).
      </p>
      <p className="mt-1 text-xs text-muted">{verdict.advice} Dit is een vuistregel, geen persoonlijk advies.</p>
    </section>
  );
}
