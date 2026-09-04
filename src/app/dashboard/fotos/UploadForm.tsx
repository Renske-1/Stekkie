"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import { addPhoto } from "./actions";

export default function UploadForm() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);

    if (files.length === 0) {
      setError("Kies eerst een foto of pdf.");
      return;
    }

    setUploading(true);
    try {
      const paths = await Promise.all(files.map((file) => uploadFile("bouwfotos", "", file)));
      const meta = new FormData();
      for (const path of paths) meta.append("paths", path);
      meta.set("caption", String(formData.get("caption") ?? ""));
      meta.set("taken_on", String(formData.get("taken_on") ?? ""));
      meta.set("folder", String(formData.get("folder") ?? ""));
      await addPhoto(meta);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Uploaden mislukt.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Foto&apos;s / pdf&apos;s</label>
        <input type="file" name="photos" accept="image/*,.pdf" multiple required className="text-sm" />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Map (optioneel)</label>
        <input
          list="fotomappen"
          name="folder"
          placeholder="bv. Tekeningen"
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Datum</label>
        <input type="date" name="taken_on" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Bijschrift</label>
        <input name="caption" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
      </div>
      {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
      <button
        type="submit"
        disabled={uploading}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 sm:col-span-4 sm:w-fit"
      >
        {uploading ? "Uploaden…" : "Uploaden"}
      </button>
    </form>
  );
}
