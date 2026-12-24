"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addInspiration } from "./actions";

function detectPlatform(url: string): "tiktok" | "instagram" | "anders" {
  if (/tiktok\.com/i.test(url)) return "tiktok";
  if (/instagram\.com/i.test(url)) return "instagram";
  return "anders";
}

/** Voegt https:// toe als dat ontbreekt — anders plakken mensen vaak een link zonder schema. */
function normalizeUrl(url: string) {
  const trimmed = url.trim();
  return trimmed && !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
}

export default function AddInspirationForm() {
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState<"tiktok" | "instagram" | "anders">("anders");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("screenshot");

    setUploading(true);
    try {
      let imagePath = "";
      if (file instanceof File && file.size > 0) {
        imagePath = await uploadFile("inspiratie", "", file);
      }
      const meta = new FormData();
      meta.set("url", normalizeUrl(String(formData.get("url") ?? "")));
      meta.set("platform", String(formData.get("platform") ?? "anders"));
      meta.set("category", String(formData.get("category") ?? ""));
      meta.set("note", String(formData.get("note") ?? ""));
      meta.set("image_path", imagePath);
      await addInspiration(meta);
      form.reset();
      setPlatform("anders");
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuw idee" title="Nieuw idee">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <div className="sm:col-span-2">
          <Input
            label="Link (TikTok / Instagram)"
            type="text"
            inputMode="url"
            name="url"
            required
            placeholder="https://..."
            onChange={(e) => setPlatform(detectPlatform(e.target.value))}
          />
        </div>
        <Select
          label="Platform"
          name="platform"
          value={platform}
          onChange={(e) => setPlatform(e.target.value as typeof platform)}
        >
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
          <option value="anders">Anders</option>
        </Select>
        <Input label="Categorie (optioneel)" list="inspiratiecategorieen" name="category" placeholder="bv. Keuken" />
        <div className="sm:col-span-2">
          <Input label="Notitie (optioneel)" name="note" placeholder="Waarom vind je dit leuk?" />
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs text-muted">Screenshot (optioneel)</label>
          <input type="file" name="screenshot" accept="image/*" className="text-sm" />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
        <Button type="submit" disabled={uploading} className="sm:col-span-4 sm:w-fit">
          {uploading ? "Opslaan…" : "Opslaan"}
        </Button>
      </form>
    </AddCard>
  );
}
