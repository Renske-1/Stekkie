"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/errors";
import { getHouseholdOwnerId } from "@/lib/household";
import { zoekVuilnisAdressen } from "@/lib/vuilnis";

export async function setVuilnisAdres(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const postcode = String(formData.get("postcode") ?? "")
    .replace(/\s+/g, "")
    .toUpperCase();
  const raw = String(formData.get("huisnummer") ?? "").trim();
  const match = raw.match(/^(\d+)\s*([a-zA-Z]*)$/);

  if (!/^[1-9][0-9]{3}[A-Z]{2}$/.test(postcode) || !match) {
    throw new UserError("Vul een geldige postcode (bv. 1234AB) en huisnummer in (bv. 19 of 19G).");
  }
  const [, nummer, toevoeging] = match;

  let adressen;
  try {
    adressen = await zoekVuilnisAdressen(postcode, nummer);
  } catch {
    throw new UserError("Kon het adres niet ophalen bij de Afvalstoffendienst. Probeer het later opnieuw.");
  }

  if (adressen.length === 0) {
    throw new UserError(
      "Geen adres gevonden voor deze postcode/huisnummer. De Afvalstoffendienst dekt 's-Hertogenbosch, Heusden, Oisterwijk, Vught en Bernheze — woon je daarbuiten, dan werkt deze koppeling helaas niet.",
    );
  }

  const wanted = toevoeging.toUpperCase();
  const found = adressen.length === 1 ? adressen[0] : adressen.find((a) => (a.huisletter ?? "").toUpperCase() === wanted);

  if (!found) {
    const opties = adressen.map((a) => a.description).join(", ");
    throw new UserError(`Geen exacte match. Bedoelde je een van: ${opties}?`);
  }

  const { error } = await supabase.from("household_settings").upsert({
    owner_id: await getHouseholdOwnerId(supabase),
    vuilnis_bagid: found.bagid,
    vuilnis_adres: found.description,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/vuilnis");
  revalidatePath("/dashboard");
}

export async function clearVuilnisAdres() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new UserError("Niet ingelogd.");

  const { error } = await supabase.from("household_settings").upsert({
    owner_id: await getHouseholdOwnerId(supabase),
    vuilnis_bagid: null,
    vuilnis_adres: null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/vuilnis");
}
