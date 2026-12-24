import Link from "next/link";
import { PotDrawing, type Growth, type PotColor } from "@/components/drawings";
import { formatCurrency } from "@/lib/format";
import type { Pot, PotCategory } from "@/lib/pots";

const COLOR: Record<PotCategory, PotColor> = { reservering: "blue", onderhoud: "gold", buffer: "plum" };

/** Hoe ver de plant is: naar het aantal maanden inleg dat erin zit. */
function growthOf(pot: Pot): Growth {
  const balance = pot.state?.balance ?? 0;
  if (balance <= 0) return 0;
  const months = pot.perMonth > 0 ? balance / pot.perMonth : 6;
  return months < 2 ? 1 : months < 6 ? 2 : 3;
}

/** De potjes op Overzicht: hoe voller, hoe groter de plant. */
export default function PotsCard({ pots }: { pots: Pot[] }) {
  const shown = pots.filter((p) => p.state || p.perMonth > 0);
  if (shown.length === 0) return null;
  const tracking = shown.some((p) => p.state);

  return (
    <section className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="text-lg text-foreground">{tracking ? "Je potjes groeien" : "Je potjes"}</h2>
      <Link href="/dashboard/budget" className="mt-2 flex justify-around gap-2 hover:opacity-90">
        {shown.map((pot) => (
          <span key={pot.category} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <PotDrawing color={COLOR[pot.category]} growth={growthOf(pot)} className="h-24 w-auto sm:h-28" />
            <span className={`tabular mt-2 font-extrabold ${pot.state && pot.state.balance < 0 ? "text-danger" : "text-foreground"}`}>
              {pot.state ? formatCurrency(pot.state.balance) : `+ ${formatCurrency(pot.perMonth)}`}
            </span>
            <span className="text-xs text-muted">{pot.label}</span>
            {!pot.state && <span className="text-xs text-muted">per maand</span>}
          </span>
        ))}
      </Link>
      {!tracking && <p className="mt-3 text-sm text-muted">Hou bij Vast budget bij wat er al in zit, dan zie je je potjes hier groeien.</p>}
    </section>
  );
}
