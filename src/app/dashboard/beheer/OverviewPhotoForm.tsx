"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Button from "@/components/ui/Button";
import { removeOverviewPhoto, setOverviewPhoto } from "./actions";

export default function OverviewPhotoForm({ photoUrl }: { photoUrl: string | null }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const file = new FormData(form).get("photo");

    if (!(file instanceof File) || file.size === 0) {
      setError("Kies eerst een foto.");
      return;
    }

    setUploading(true);
    try {
      const path = await uploadFile("overzicht", "", file);
      await setOverviewPhoto(path);
      form.reset();
    } catch (err) {
      setError(actionErrorMessage(err, "Uploaden mislukt."));
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setUploading(true);
    try {
      await removeOverviewPhoto();
    } catch (err) {
      setError(actionErrorMessage(err, "Verwijderen mislukt."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Foto op Overzicht</h2>
      <p className="mb-4 text-xs text-muted">
        Optioneel: een eigen foto bovenaan je Overzicht-pagina. Zonder foto zie je een gewone titelbalk.
      </p>

      {photoUrl && (
        <div className="mb-4 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl} alt="Huidige foto op Overzicht" className="h-20 w-32 rounded-lg object-cover" />
          <button
            type="button"
            onClick={handleRemove}
            disabled={uploading}
            className="text-xs text-muted hover:text-danger disabled:opacity-60"
          >
            Verwijderen
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="file" name="photo" accept="image/*" className="text-sm" />
        <Button type="submit" disabled={uploading} className="sm:w-fit">
          {uploading ? "Bezig…" : photoUrl ? "Vervangen" : "Uploaden"}
        </Button>
      </form>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
