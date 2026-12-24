"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { checkLockCode, failedAttemptUpdate, hashLockCode, MIN_NEW_CODE_LENGTH } from "@/lib/lockCode";
import { friendlyError } from "@/lib/errors";

/**
 * De velden van de toegangscode (hash, foute pogingen, wachttijd) mogen niet via de gewone
 * gebruikerssessie te wijzigen zijn: anders kan iemand met je ontgrendelde telefoon het slot
 * rechtstreeks via de database uitzetten. In de database houdt een trigger ze daarom vast voor
 * ingelogde gebruikers; wij lezen en schrijven ze hier met de service-client, altijd gefilterd
 * op het eigen user_id. Zonder service-sleutel (bv. lokaal) vallen we terug op de gewone sessie.
 */
async function lockContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const db: SupabaseClient = process.env.SUPABASE_SERVICE_ROLE_KEY ? createServiceClient() : supabase;
  return { db, userId: user.id };
}

type LockRow = { lock_code_hash: string | null; lock_failed_attempts: number | null; lock_locked_until: string | null };

async function readLock(db: SupabaseClient, userId: string): Promise<LockRow | null> {
  const { data } = await db
    .from("house_settings")
    .select("lock_code_hash, lock_failed_attempts, lock_locked_until")
    .eq("user_id", userId)
    .maybeSingle();
  return data as LockRow | null;
}

export type VerifyLockCodeResult = { ok: boolean; lockedForSeconds?: number };

/**
 * Controleert de code met de pogingen-teller: na elke 5 foute pogingen moet je even wachten
 * (30s, dan 60s, dan 120s, ...) — anders zou een korte code simpelweg te doorlopen zijn.
 */
async function checkWithAttempts(db: SupabaseClient, userId: string, row: LockRow, code: string): Promise<VerifyLockCodeResult> {
  if (!row.lock_code_hash) return { ok: false };

  const lockedUntil = row.lock_locked_until ? new Date(row.lock_locked_until).getTime() : null;
  if (lockedUntil && lockedUntil > Date.now()) {
    return { ok: false, lockedForSeconds: Math.ceil((lockedUntil - Date.now()) / 1000) };
  }

  const check = checkLockCode(code, userId, row.lock_code_hash);
  if (check.ok) {
    await db
      .from("house_settings")
      .update({
        lock_failed_attempts: 0,
        lock_locked_until: null,
        // Een code uit de oude tijd krijgt nu de sterkere hash.
        ...(check.upgrade ? { lock_code_hash: hashLockCode(code) } : {}),
      })
      .eq("user_id", userId);
    return { ok: true };
  }

  const failure = failedAttemptUpdate(row.lock_failed_attempts ?? 0);
  await db.from("house_settings").update(failure.update).eq("user_id", userId);
  return { ok: false, lockedForSeconds: failure.lockedForSeconds };
}

function wrongCodeMessage(result: VerifyLockCodeResult) {
  if (result.lockedForSeconds) {
    return `Te veel foute pogingen. Probeer het over ${result.lockedForSeconds} seconden opnieuw.`;
  }
  return "De huidige code klopt niet.";
}

export async function setLockCode(formData: FormData) {
  const ctx = await lockContext();
  if (!ctx) throw new UserError("Niet ingelogd.");

  const current = String(formData.get("current") ?? "");
  const code = String(formData.get("code") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (code.length < MIN_NEW_CODE_LENGTH) throw new UserError(`De code moet minimaal ${MIN_NEW_CODE_LENGTH} cijfers lang zijn.`);
  if (!/^[0-9]+$/.test(code)) throw new UserError("De code mag alleen uit cijfers bestaan.");
  if (code !== confirm) throw new UserError("De codes komen niet overeen.");

  // Is er al een code? Dan eerst de huidige code, anders kan wie je telefoon heeft hem zomaar vervangen.
  const row = await readLock(ctx.db, ctx.userId);
  if (row?.lock_code_hash) {
    const result = await checkWithAttempts(ctx.db, ctx.userId, row, current);
    if (!result.ok) throw new UserError(wrongCodeMessage(result));
  }

  const { error } = await ctx.db.from("house_settings").upsert({
    user_id: ctx.userId,
    lock_code_hash: hashLockCode(code),
    lock_failed_attempts: 0,
    lock_locked_until: null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

export async function clearLockCode(formData: FormData) {
  const ctx = await lockContext();
  if (!ctx) throw new UserError("Niet ingelogd.");

  const row = await readLock(ctx.db, ctx.userId);
  if (row?.lock_code_hash) {
    const result = await checkWithAttempts(ctx.db, ctx.userId, row, String(formData.get("current") ?? ""));
    if (!result.ok) throw new UserError(wrongCodeMessage(result));
  }

  const { error } = await ctx.db
    .from("house_settings")
    .update({
      lock_code_hash: null,
      lock_failed_attempts: 0,
      lock_locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", ctx.userId);

  if (error) throw new UserError(friendlyError(error));

  revalidatePath("/dashboard/beheer");
  revalidatePath("/dashboard", "layout");
}

export async function verifyLockCode(code: string): Promise<VerifyLockCodeResult> {
  const ctx = await lockContext();
  if (!ctx) return { ok: false };
  const row = await readLock(ctx.db, ctx.userId);
  if (!row) return { ok: false };
  return checkWithAttempts(ctx.db, ctx.userId, row, code);
}
