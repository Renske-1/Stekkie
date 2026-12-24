"use server";

import { UserError } from "@/lib/userError";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { createBackup, getBackupDownloadUrl, verifyBackup } from "@/lib/backup";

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

export async function getBackupUrl(name: string) {
  if (!(await isAdmin())) throw new UserError("Geen toegang.");
  return getBackupDownloadUrl(name);
}
