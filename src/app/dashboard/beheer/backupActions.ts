"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { createBackup, getBackupDownloadUrl, previewRestore, restoreBackup, verifyBackup } from "@/lib/backup";
import { getHouseholdOwnerId } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";

export async function createBackupNow() {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  const result = await createBackup();
  revalidatePath("/dashboard/beheer/back-ups");
  return { rows: result.rows, errors: result.errors };
}

export async function checkBackupAction(name: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  return verifyBackup(name);
}

export async function previewRestoreAction(name: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  return previewRestore(name, await getHouseholdOwnerId(await createClient()));
}

export async function restoreBackupAction(name: string, parts: string[], overwrite: boolean) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  const rows = await restoreBackup(name, await getHouseholdOwnerId(await createClient()), parts, overwrite === true);
  revalidatePath("/dashboard", "layout");
  return rows;
}

export async function getBackupUrl(name: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  return getBackupDownloadUrl(name);
}
