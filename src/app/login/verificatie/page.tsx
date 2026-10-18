import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { needsSecondStep } from "@/lib/mfa";
import AuthShell from "@/components/AuthShell";
import VerifyForm from "./VerifyForm";

export const metadata = { title: "Controle" };

export default async function VerificatiePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!needsSecondStep(session?.access_token, user.factors)) redirect("/dashboard");

  return (
    <AuthShell>
      <VerifyForm />
    </AuthShell>
  );
}
