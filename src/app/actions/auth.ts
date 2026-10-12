"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error: string } | undefined;
export type ResetRequestState = { message: string } | undefined;

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function login(_prevState: AuthFormState, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Vul e-mailadres en wachtwoord in." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Inloggen mislukt. Controleer je e-mailadres en wachtwoord." };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function signUp(_prevState: AuthFormState, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!email || !password) {
    return { error: "Vul e-mailadres en wachtwoord in." };
  }
  if (password.length < 8) {
    return { error: "Wachtwoord moet minimaal 8 tekens lang zijn." };
  }
  if (password !== confirmPassword) {
    return { error: "Wachtwoorden komen niet overeen." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm?next=/dashboard` },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "Dit e-mailadres is al geregistreerd. Probeer in te loggen." };
    }
    // De database weigert nieuwe accounts als registratie dicht staat en dit adres niet is uitgenodigd.
    if (error.message.toLowerCase().includes("database error")) {
      return {
        error:
          "Registreren is alleen mogelijk met een uitnodiging. Gebruik het e-mailadres waarmee je bent uitgenodigd.",
      };
    }
    return { error: "Registreren mislukt. Probeer het opnieuw." };
  }

  redirect("/signup/bevestig-email");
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
