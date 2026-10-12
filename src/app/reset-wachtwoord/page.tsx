import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ResetWachtwoordForm from "./ResetWachtwoordForm";

export const metadata = { title: "Nieuw wachtwoord instellen" };

export default async function ResetWachtwoordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/forgot-wachtwoord");

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--huis-donker)] px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-xl font-semibold text-[var(--huis-donker)]">Nieuw wachtwoord</h1>
        <p className="mt-1 mb-6 text-sm text-gray-500">Kies een nieuw wachtwoord voor je account.</p>
        <ResetWachtwoordForm />
      </div>
    </div>
  );
}
