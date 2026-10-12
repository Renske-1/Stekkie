import Link from "next/link";

export const metadata = { title: { absolute: "Bevestig je e-mailadres — Stekkie" } };

export default function BevestigEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--huis-donker)] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
        <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Controleer je e-mail</h1>
        <p className="mt-3 text-sm text-gray-500">
          We hebben een bevestigingslink gestuurd naar je e-mailadres. Klik op de link in de
          e-mail om je account te activeren en in te loggen.
        </p>
        <p className="mt-4 text-xs text-gray-400">Geen mail ontvangen? Kijk ook even bij spam.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
        >
          Terug naar inloggen
        </Link>
      </div>
    </div>
  );
}
