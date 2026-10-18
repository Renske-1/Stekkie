"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { hasVerifiedFactor } from "@/lib/mfa";

export type AuthFormState = { error: string } | undefined;
export type ResetRequestState = { message: string } | undefined;

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function login(_prevState: AuthFormState, formData: FormData) {
  const identifier = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!identifier || !password) {
    return { error: "Vul je e-mailadres of gebruikersnaam en wachtwoord in." };
  }

  // Kinderen loggen in met een gebruikersnaam; die zoeken we hier (alleen op de server) om naar het
  // bijbehorende account. Een onbekende naam geeft dezelfde melding als een fout wachtwoord.
  let email = identifier;
  if (!identifier.includes("@")) {
    const admin = createServiceClient();
    const username = identifier.toLowerCase();
    const { data: kid } = await admin.from("kid_profiles").select("auth_email").eq("username", username).maybeSingle();
    const { data: viewer } = kid ? { data: null } : await admin.from("noodmap_viewers").select("auth_email").eq("username", username).maybeSingle();
    email = ((kid?.auth_email ?? viewer?.auth_email) as string | undefined) ?? "onbekend@kind.stekkie.example.com";
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { error: "Inloggen mislukt. Controleer je gegevens." };
  }

  // Is tweestapsverificatie ingesteld, dan moet eerst nog de code uit de app worden ingevuld.
  if (hasVerifiedFactor(data.user.factors)) redirect("/login/verificatie");

  const [{ data: kidProfile }, { data: viewerProfile }] = await Promise.all([
    supabase.from("kid_profiles").select("kid_id").eq("kid_id", data.user.id).maybeSingle(),
    supabase.from("noodmap_viewers").select("viewer_id").eq("viewer_id", data.user.id).maybeSingle(),
  ]);
  // Net ingelogd met wachtwoord: de toegangscode hoeft dan niet meteen nog een keer (zie LockScreen).
  (await cookies()).set("stekkie_fresh", "1", { maxAge: 120, path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  redirect(kidProfile ? "/kind" : viewerProfile ? "/noodmap" : "/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(_prevState: ResetRequestState, formData: FormData) {
  const neutral = {
    message:
      "Als dit e-mailadres bij ons bekend is, ontvang je binnen enkele minuten een e-mail met een link om je wachtwoord opnieuw in te stellen.",
  };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return neutral;

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-wachtwoord`,
  });

  return neutral;
}

export async function updatePassword(_prevState: AuthFormState, formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) {
    return { error: "Wachtwoord moet minimaal 8 tekens lang zijn." };
  }
  if (password !== confirmPassword) {
    return { error: "Wachtwoorden komen niet overeen." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: "Wachtwoord wijzigen mislukt. Vraag een nieuwe link aan." };
  }

  redirect("/dashboard");
}
