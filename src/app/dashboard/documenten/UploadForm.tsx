"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import { addDocument } from "./actions";

export default function UploadForm() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const file = new FormData(form).get("file");

    if (!(file instanceof File) || file.size === 0) {
      setError("Kies eerst een bestand.");
      return;
    }

    setUploading(true);
    try {
      const path = await uploadFile("documenten", "", file);
      const meta = new FormData();
      meta.set("path", path);
      meta.set("name", file.name);
      await addDocument(meta);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Uploaden mislukt.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="file" name="file" required className="text-sm" />
      <button
        type="submit"
        disabled={uploading}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 sm:w-fit"
      >
        {uploading ? "Uploaden…" : "Uploaden"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
