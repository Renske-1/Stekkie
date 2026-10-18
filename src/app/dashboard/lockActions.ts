"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkLockCode, hashLockCode, MIN_NEW_CODE_LENGTH } from "@/lib/lockCode";
import { friendlyError } from "@/lib/errors";

export async function setLockCode(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const code = String(formData.get("code") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (code.length < MIN_NEW_CODE_LENGTH) throw new Error(`De code moet minimaal ${MIN_NEW_CODE_LENGTH} cijfers lang zijn.`);
  if (!/^[0-9]+$/.test(code)) throw new Error("De code mag alleen uit cijfers bestaan.");
  if (code !== confirm) throw new Error("De codes komen niet overeen.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    lock_code_hash: hashLockCode(code),
    lock_failed_attempts: 0,
    lock_locked_until: null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

export async function clearLockCode() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");

  const { error } = await supabase.from("house_settings").upsert({
    user_id: user.id,
    lock_code_hash: null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(friendlyError(error));

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

const MAX_ATTEMPTS = 5;
const BASE_LOCKOUT_SECONDS = 30;

export type VerifyLockCodeResult = { ok: boolean; lockedForSeconds?: number };

/**
 * Na elke 5 foute pogingen moet je even wachten (30s, dan 60s, dan 120s, ...) voor je het
 * opnieuw mag proberen — anders zou een 4-cijferige code simpelweg te doorlopen zijn.
 */
export async function verifyLockCode(code: string): Promise<VerifyLockCodeResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const { data } = await supabase
    .from("house_settings")
    .select("lock_code_hash, lock_failed_attempts, lock_locked_until")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data?.lock_code_hash) return { ok: false };

  const lockedUntil = data.lock_locked_until ? new Date(data.lock_locked_until).getTime() : null;
  if (lockedUntil && lockedUntil > Date.now()) {
    return { ok: false, lockedForSeconds: Math.ceil((lockedUntil - Date.now()) / 1000) };
  }

  const check = checkLockCode(code, user.id, data.lock_code_hash);
  if (check.ok) {
    await supabase
      .from("house_settings")
      .update({
        lock_failed_attempts: 0,
        lock_locked_until: null,
        // Een code uit de oude tijd krijgt nu de sterkere hash.
        ...(check.upgrade ? { lock_code_hash: hashLockCode(code) } : {}),
      })
      .eq("user_id", user.id);
    return { ok: true };
  }

  const attempts = (data.lock_failed_attempts ?? 0) + 1;
  const update: Record<string, unknown> = { lock_failed_attempts: attempts };
  let lockedForSeconds: number | undefined;

  if (attempts % MAX_ATTEMPTS === 0) {
    const lockoutRound = attempts / MAX_ATTEMPTS - 1;
    lockedForSeconds = BASE_LOCKOUT_SECONDS * 2 ** lockoutRound;
    update.lock_locked_until = new Date(Date.now() + lockedForSeconds * 1000).toISOString();
  }

  await supabase.from("house_settings").update(update).eq("user_id", user.id);

  return { ok: false, lockedForSeconds };
}
