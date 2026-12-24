"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addPhoto } from "./actions";

export default function UploadForm() {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const files = [...formData.getAll("photos"), ...formData.getAll("pdfs")].filter(
      (f): f is File => f instanceof File && f.size > 0,
    );

    if (files.length === 0) {
      setError("Kies eerst een foto of pdf.");
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: files.length });
    try {
      // Één voor één uploaden i.p.v. allemaal tegelijk: bij meerdere grote foto's vanaf een
      // telefoon verdringen gelijktijdige uploads elkaars bandbreedte, waardoor alles traag
      // wordt en uiteindelijk vastloopt. Zo krijgt elke foto de volle verbinding, en zie je
      // voortgang i.p.v. alleen een spinner.
      const paths: string[] = [];
      for (const file of files) {
        paths.push(await uploadFile("bouwfotos", "", file));
        setProgress({ done: paths.length, total: files.length });
      }
      const meta = new FormData();
      for (const path of paths) meta.append("paths", path);
      meta.set("caption", String(formData.get("caption") ?? ""));
      meta.set("taken_on", String(formData.get("taken_on") ?? ""));
      meta.set("folder", String(formData.get("folder") ?? ""));
      await addPhoto(meta);
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Uploaden mislukt."));
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Foto's uploaden" title="Foto's uploaden">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs text-muted">Foto&apos;s</label>
          <input type="file" name="photos" accept="image/*" multiple className="text-sm" />
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs text-muted">Pdf&apos;s (optioneel, bv. tekeningen)</label>
          <input type="file" name="pdfs" accept=".pdf,application/pdf" multiple className="text-sm" />
        </div>
        <Input label="Map (optioneel)" list="fotomappen" name="folder" placeholder="bv. Tekeningen" />
        <Input label="Datum" type="date" name="taken_on" />
        <Input label="Bijschrift" name="caption" />
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={uploading} className="sm:col-span-4 sm:w-fit">
          {uploading ? `Uploaden… (${progress?.done ?? 0}/${progress?.total ?? 0})` : "Uploaden"}
        </Button>
      </form>
    </AddCard>
  );
}
