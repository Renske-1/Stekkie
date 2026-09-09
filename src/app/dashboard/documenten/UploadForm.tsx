"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addDocument } from "./actions";

export default function UploadForm({ onUploaded }: { onUploaded?: () => void }) {
  const [open, setOpen] = useState(false);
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
      meta.set("note", String(new FormData(form).get("note") ?? ""));
      await addDocument(meta);
      form.reset();
      setOpen(false);
      onUploaded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Uploaden mislukt.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Bestand uploaden" title="Bestand uploaden">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="file" name="file" required className="text-sm" />
        <Input label="Notitie (optioneel)" name="note" placeholder="Bv. betaald op 9-9" />
        <Button type="submit" disabled={uploading} className="sm:w-fit">
          {uploading ? "Uploaden…" : "Uploaden"}
        </Button>
        {error && <p className="text-xs text-danger">{error}</p>}
      </form>
    </AddCard>
  );
}
