"use client";

import Link from "next/link";

const pill = "rounded-full px-4 py-1.5 text-sm font-medium transition";

/** Keuzes boven de printversie. Verdwijnt bij het afdrukken. */
export default function PrintToolbar({
  backHref,
  mode,
  includeSecrets,
  chapterId,
  chapterTitle,
  canSecrets,
}: {
  backHref: string;
  mode: "blanco" | "ingevuld";
  includeSecrets: boolean;
  chapterId: string | null;
  chapterTitle: string | null;
  canSecrets: boolean;
}) {
  const href = (next: { modus?: string; gevoelig?: boolean; hoofdstuk?: string | null }) => {
    const params = new URLSearchParams();
    const modus = next.modus ?? mode;
    if (modus !== "ingevuld") params.set("modus", modus);
    const gevoelig = next.gevoelig ?? includeSecrets;
    if (gevoelig && modus === "ingevuld") params.set("gevoelig", "1");
    const hoofdstuk = next.hoofdstuk === undefined ? chapterId : next.hoofdstuk;
    if (hoofdstuk) params.set("hoofdstuk", hoofdstuk);
    const query = params.toString();
    return `/afdrukken${query ? `?${query}` : ""}`;
  };

  return (
    <div className="nm-noprint sticky top-0 z-20 border-b border-black/10 bg-[#faf7f2]/95 backdrop-blur" style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif", color: "#23291f" }}>
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
        <Link href={backHref} className="text-sm text-[#6b7566] hover:text-[#23291f]">
          ← Terug
        </Link>

        <div className="flex gap-1 rounded-full bg-black/5 p-1" role="group" aria-label="Soort afdruk">
          <Link href={href({ modus: "ingevuld" })} className={`${pill} ${mode === "ingevuld" ? "bg-white shadow-sm" : "text-[#6b7566]"}`} aria-current={mode === "ingevuld"}>
            Ingevuld
          </Link>
          <Link href={href({ modus: "blanco" })} className={`${pill} ${mode === "blanco" ? "bg-white shadow-sm" : "text-[#6b7566]"}`} aria-current={mode === "blanco"}>
            Blanco, om met de hand in te vullen
          </Link>
        </div>

        {mode === "ingevuld" && canSecrets && (
          <Link href={href({ gevoelig: !includeSecrets })} className="flex items-center gap-2 text-sm">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded border ${includeSecrets ? "border-[#149a5e] bg-[#149a5e] text-white" : "border-[#8a9a78] bg-white"}`}
              aria-hidden="true"
            >
              {includeSecrets && "✓"}
            </span>
            Gevoelige gegevens meenemen (BSN, IBAN, medisch, wensen)
          </Link>
        )}

        {chapterId && (
          <Link href={href({ hoofdstuk: null })} className="text-sm text-[#149a5e] hover:underline">
            Alleen &quot;{chapterTitle}&quot; · toon de hele map
          </Link>
        )}

        <button
          type="button"
          onClick={() => window.print()}
          className="ml-auto rounded-full bg-gradient-to-b from-[#149a5e] to-[#0c7548] px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:brightness-105"
        >
          Afdrukken of opslaan als pdf
        </button>
      </div>
      {mode === "ingevuld" && includeSecrets && (
        <p className="bg-yellow-100 px-4 py-2 text-center text-xs text-yellow-900">
          Let op: op papier staan dan gevoelige gegevens. Bewaar de map op een veilige plek.
        </p>
      )}
      <p className="px-4 pb-2 text-center text-xs text-[#6b7566]">
        Tip: kies bij het afdrukken &quot;Achtergrondafbeeldingen&quot; aan en stel de schaal in op 100% (niet &quot;aanpassen aan pagina&quot;). Dubbelzijdig printen werkt prima.
      </p>
    </div>
  );
}
