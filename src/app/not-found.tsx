import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="h-9 w-auto rounded-lg" />
      <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Deze pagina bestaat niet</h1>
      <p className="text-sm text-muted">De link klopt niet meer, of de pagina is verplaatst.</p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
      >
        Naar Overzicht
      </Link>
    </div>
  );
}
