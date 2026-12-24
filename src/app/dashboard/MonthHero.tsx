import Link from "next/link";
import { HouseScene } from "@/components/drawings";
import { formatCurrency } from "@/lib/format";
import type { FreeToSpend } from "@/lib/freeToSpend";

/** Hele euro's, altijd aan de voorzichtige kant: wat je over hebt naar beneden, een tekort naar boven. */
const euros = (amount: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.abs(Math.floor(amount)));

/** De kop van Overzicht: wat je deze maand nog vrij kunt besteden. Op de telefoon loopt hij door tot de randen van het scherm. */
export default function MonthHero({
  greeting,
  result,
  daysLeft,
  unsortedCount,
  photoUrl,
}: {
  greeting: string;
  result: FreeToSpend | null;
  daysLeft: number;
  unsortedCount: number;
  photoUrl: string | null;
}) {
  const short = result !== null && result.free < 0;
  const rows: [string, number][] = result
    ? [
        ["Inkomen", result.income],
        ["Vaste lasten en potjes", -result.expenses],
        ["Sparen", -result.savings],
        ["Meer uitgegeven dan gepland", -result.extra],
      ]
    : [];

  return (
    <section className="relative -mx-6 -mt-20 overflow-hidden bg-[var(--hero-bg)] px-6 pt-20 pb-[190px] text-white sm:-mx-10 sm:px-10 md:mx-0 md:mt-0 md:rounded-3xl md:px-9 md:pt-9 md:pb-[96px]">
      {photoUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0c4634]/90 via-[#0c4634]/65 to-[#0c4634]/20" />
        </>
      ) : (
        <HouseScene />
      )}
      <div className="relative md:max-w-[55%]">
        <h1 className="sr-only">Overzicht</h1>
        {result ? (
          <>
            <p className="font-bold">{short ? `${greeting}, je komt deze maand tekort` : `${greeting}, je hebt deze maand nog`}</p>
            <p className="text-[clamp(3.5rem,19vw,5rem)] leading-none font-black tracking-tight md:text-[5rem]">{euros(result.free)}</p>
            <p className="mt-1 font-bold">{short ? "volgens je Vast budget en je uitgaven" : "vrij te besteden"}</p>
            {!short && <p className="font-bold">{daysLeft > 1 ? `nog ${daysLeft} dagen, zo’n ${euros(result.free / daysLeft)} per dag` : "vandaag is de laatste dag"}</p>}
            <details className="group mt-2 w-fit max-w-full">
              <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 text-sm font-bold underline decoration-white/50 underline-offset-4 [&::-webkit-details-marker]:hidden">
                Zo is dit berekend
              </summary>
              <div className="mb-6 rounded-2xl bg-[#0c4634] p-4 text-sm">
                <dl className="flex flex-col gap-1.5">
                  {rows
                    .filter(([label, amount]) => label === "Inkomen" || Math.abs(amount) > 0.004)
                    .map(([label, amount]) => (
                      <div key={label} className="flex justify-between gap-6">
                        <dt>{label}</dt>
                        <dd className="tabular font-bold whitespace-nowrap">{formatCurrency(amount)}</dd>
                      </div>
                    ))}
                  <div className="flex justify-between gap-6 border-t border-white/25 pt-1.5 font-extrabold">
                    <dt>{short ? "Tekort" : "Vrij te besteden"}</dt>
                    <dd className="tabular whitespace-nowrap">{formatCurrency(result.free)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-white/85">
                  Vaste lasten tellen meteen mee, ook als ze nog afgeschreven moeten worden.
                  {unsortedCount > 0 && (
                    <>
                      {" "}
                      <Link href="/dashboard/bank?filter=nieuw" className="underline">
                        {unsortedCount === 1 ? "1 bankregel is" : `${unsortedCount} bankregels zijn`} nog niet ingedeeld
                      </Link>{" "}
                      en {unsortedCount === 1 ? "telt" : "tellen"} nog niet mee.
                    </>
                  )}
                </p>
              </div>
            </details>
          </>
        ) : (
          <>
            <p className="font-bold">{greeting}</p>
            <p className="mt-1 text-3xl leading-tight font-black">Wat kun je deze maand vrij besteden?</p>
            <p className="mt-2 max-w-sm">
              Zet je inkomen en vaste lasten in{" "}
              <Link href="/dashboard/budget" className="font-bold underline underline-offset-4">
                Vast budget
              </Link>
              , dan zie je het hier meteen.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
