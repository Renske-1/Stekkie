import Image from "next/image";
import Link from "next/link";
import { getSiteContent } from "@/lib/siteContent";
import SignupForm from "./SignupForm";

export default async function SignupPage() {
  const { signupsOpen } = await getSiteContent();
  if (signupsOpen) return <SignupForm />;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--color-sidebar-bg)] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 text-center shadow-xl">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} className="mx-auto h-10 w-auto rounded-lg" />
        <h1 className="mt-6 text-lg font-semibold text-[var(--huis-donker)]">Registreren is niet mogelijk</h1>
        <p className="mt-2 text-sm text-muted">Stekkie is op dit moment alleen toegankelijk voor genodigden.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          Inloggen
        </Link>
      </div>
    </div>
  );
}
