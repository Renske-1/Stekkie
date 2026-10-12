import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthShell from "@/components/AuthShell";
import ResetWachtwoordForm from "./ResetWachtwoordForm";

export const metadata = { title: "Nieuw wachtwoord instellen" };

export default async function ResetWachtwoordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/forgot-wachtwoord");

  return (
    <AuthShell>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Nieuw wachtwoord</h1>
        <p className="mt-1.5 mb-8 text-sm text-muted">Kies een nieuw wachtwoord voor je account.</p>
        <ResetWachtwoordForm />
      </div>
    </AuthShell>
  );
}
