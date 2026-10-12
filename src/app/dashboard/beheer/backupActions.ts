"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin";
import { createBackup, getBackupDownloadUrl } from "@/lib/backup";

export async function createBackupNow() {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  const result = await createBackup();
  revalidatePath("/dashboard/beheer/back-ups");
  return { rows: result.rows, errors: result.errors };
}

export async function getBackupUrl(name: string) {
  if (!(await isAdmin())) throw new Error("Geen toegang.");
  return getBackupDownloadUrl(name);
}
