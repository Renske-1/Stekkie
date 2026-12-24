"use server";

import { UserError } from "@/lib/userError";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireParent } from "@/lib/kidSession";
import { normalizeTotpCode } from "@/lib/mfa";
import type { AuthFormState } from "./auth";

const WRONG_CODE = "Die code klopt niet of is verlopen. Vul de nieuwste code uit je app in.";
const NOT_AVAILABLE = "Tweestapsverificatie is nog niet beschikbaar. Zet het eerst aan in Supabase (Authentication, Multi-Factor Authentication, TOTP).";

function enrollError(message: string | undefined) {
  return message && /disabled|not enabled|not allowed/i.test(message) ? NOT_AVAILABLE : "Instellen mislukt. Probeer het nog eens.";
}

/** De tweede stap bij het inloggen: de code uit de authenticator-app. */
export async function verifyLoginCode(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const code = normalizeTotpCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "Vul de 6 cijfers uit je authenticator-app in." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) redirect("/dashboard");

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: WRONG_CODE };

  // Net volledig ingelogd: de toegangscode hoeft dan niet meteen nog een keer (zie LockScreen).
  (await cookies()).set("stekkie_fresh", "1", { maxAge: 120, path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  redirect("/dashboard");
}

export type MfaEnrollment = { factorId: string; qr: string; secret: string };

/** Begint met instellen: geeft de QR-code en de sleutel die je in je authenticator-app zet. */
export async function startMfaEnroll(): Promise<MfaEnrollment> {
  await requireParent();
  const supabase = await createClient();

  const { data: list } = await supabase.auth.mfa.listFactors();
  if ((list?.totp?.length ?? 0) > 0) throw new UserError("Tweestapsverificatie staat al aan.");
  // Een eerdere, niet afgemaakte poging weghalen, anders blijft die in de weg zitten.
  for (const factor of list?.all ?? []) {
    if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "Stekkie",
    friendlyName: `Stekkie ${Date.now().toString(36)}`,
  });
  if (error || !data) throw new UserError(enrollError(error?.message));
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Rondt het instellen af met de eerste code uit de app. */
export async function confirmMfaEnroll(factorId: string, rawCode: string) {
  await requireParent();
  const code = normalizeTotpCode(rawCode);
  if (!code) throw new UserError("Vul de 6 cijfers uit je authenticator-app in.");

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) throw new UserError(WRONG_CODE);

  revalidatePath("/dashboard/beheer/beveiliging");
}

/** Zet tweestapsverificatie weer uit (alleen mogelijk nadat je met je code bent ingelogd). */
export async function disableMfa(factorId: string) {
  await requireParent();
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw new UserError("Uitzetten mislukt. Log opnieuw in met je code en probeer het nog eens.");
  revalidatePath("/dashboard/beheer/beveiliging");
}
