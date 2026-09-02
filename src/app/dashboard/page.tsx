import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { daysBetween, formatCurrency, formatDate } from "@/lib/format";
import { updateMoveInDate } from "./actions";

export default async function OverzichtPage() {
  const supabase = await createClient();

  const [buildCosts, oneTimeCosts, purchases, gifts, savingsGoals, houseSettings] = await Promise.all([
    supabase.from("build_costs").select("amount"),
    supabase.from("one_time_costs").select("amount"),
    supabase.from("purchases").select("amount_now"),
    supabase.from("gifts").select("amount, status"),
    supabase.from("savings_goals").select("month, end_balance").order("month", { ascending: true }),
    supabase.from("house_settings").select("move_in_date").maybeSingle(),
  ]);

  const totaalBouwkosten =
    (buildCosts.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0) +
    (oneTimeCosts.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0) +
    (purchases.data ?? []).reduce((sum, r) => sum + Number(r.amount_now), 0);

  const schenkingenOntvangen = (gifts.data ?? [])
    .filter((g) => g.status === "ontvangen")
    .reduce((sum, g) => sum + Number(g.amount), 0);

  const goals = savingsGoals.data ?? [];
  const laatstBekend = [...goals].reverse().find((g) => g.end_balance != null);
  const spaargeld = laatstBekend ? Number(laatstBekend.end_balance) : 0;

  const beschikbaar = spaargeld + schenkingenOntvangen;
  const verschil = beschikbaar - totaalBouwkosten;

  const moveInDate = houseSettings.data?.move_in_date ?? null;
  const vandaag = new Date().toISOString().slice(0, 10);
  const eersteMaand = goals[0]?.month ?? vandaag;
  const dagenTotVerhuizing = moveInDate ? daysBetween(vandaag, moveInDate) : null;
  const voortgang = moveInDate
    ? Math.min(100, Math.max(0, (daysBetween(eersteMaand, vandaag) / daysBetween(eersteMaand, moveInDate)) * 100))
    : 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="relative h-48 overflow-hidden rounded-xl shadow-sm sm:h-64">
        <Image
          src="/huis-impressie.jpg"
          alt="Impressie van ons huis"
          fill
          priority
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 900px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <h1 className="text-2xl font-semibold text-white">Overzicht</h1>
          <p className="text-sm text-white/80">Waar staan we met het huis?</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Totale kosten tot nu toe</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-accent)]">
            {formatCurrency(totaalBouwkosten)}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            <Link href="/dashboard/kosten" className="underline hover:text-[var(--huis-accent)]">
              Bouwkosten
            </Link>{" "}
            +{" "}
            <Link href="/dashboard/eenmalige-kosten" className="underline hover:text-[var(--huis-accent)]">
              eenmalige kosten
            </Link>{" "}
            +{" "}
            <Link href="/dashboard/aankopen" className="underline hover:text-[var(--huis-accent)]">
              aankopen (nu)
            </Link>
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Beschikbaar</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--huis-groen)]">
            {formatCurrency(beschikbaar)}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            <Link href="/dashboard/spaardoelen" className="underline hover:text-[var(--huis-accent)]">
              Spaargeld
            </Link>{" "}
            +{" "}
            <Link href="/dashboard/schenkingen" className="underline hover:text-[var(--huis-accent)]">
              ontvangen schenkingen
            </Link>
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">{verschil >= 0 ? "Overschot" : "Tekort"}</p>
          <p className={`mt-1 text-2xl font-semibold ${verschil >= 0 ? "text-[var(--huis-groen)]" : "text-red-600"}`}>
            {formatCurrency(verschil)}
          </p>
          <p className="mt-1 text-xs text-gray-400">Beschikbaar minus kosten tot nu toe</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-gray-700">Verhuizing</h2>
          <form action={updateMoveInDate} className="flex items-center gap-2">
            <input
              type="date"
              name="move_in_date"
              defaultValue={moveInDate ?? ""}
              className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg border border-gray-300 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
            >
              Opslaan
            </button>
          </form>
        </div>

        {moveInDate ? (
          <>
            <p className="mb-2 text-sm text-gray-600">
              {dagenTotVerhuizing !== null && dagenTotVerhuizing >= 0
                ? `Nog ${dagenTotVerhuizing} dagen tot ${formatDate(moveInDate)}`
                : `Verhuisdatum was op ${formatDate(moveInDate)}`}
            </p>
            <div className="h-3 w-full rounded-full bg-gray-100">
              <div
                className="h-3 rounded-full bg-[var(--huis-accent)] transition-all"
                style={{ width: `${voortgang}%` }}
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-400">
            Vul een verwachte verhuisdatum in om de voortgang te zien.
          </p>
        )}
      </div>
    </div>
  );
}
