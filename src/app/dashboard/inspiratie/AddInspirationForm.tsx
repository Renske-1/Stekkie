"use client";

import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import { addInspiration } from "./actions";

function detectPlatform(url: string): "tiktok" | "instagram" | "anders" {
  if (/tiktok\.com/i.test(url)) return "tiktok";
  if (/instagram\.com/i.test(url)) return "instagram";
  return "anders";
}

export default function AddInspirationForm() {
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
      meta.set("url", String(formData.get("url") ?? ""));
      meta.set("platform", String(formData.get("platform") ?? "anders"));
      meta.set("category", String(formData.get("category") ?? ""));
      meta.set("note", String(formData.get("note") ?? ""));
      meta.set("image_path", imagePath);
      await addInspiration(meta);
      form.reset();
      setPlatform("anders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Link (TikTok / Instagram)</label>
        <input
          type="url"
          name="url"
          required
          placeholder="https://..."
          onChange={(e) => setPlatform(detectPlatform(e.target.value))}
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Platform</label>
        <select
          name="platform"
          value={platform}
          onChange={(e) => setPlatform(e.target.value as typeof platform)}
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        >
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
          <option value="anders">Anders</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted">Categorie (optioneel)</label>
        <input
          list="inspiratiecategorieen"
          name="category"
          placeholder="bv. Keuken"
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
        />
      </div>
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Notitie (optioneel)</label>
        <input name="note" placeholder="Waarom vind je dit leuk?" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
      </div>
      <div className="flex flex-col gap-1 sm:col-span-2">
        <label className="text-xs text-muted">Screenshot (optioneel)</label>
        <input type="file" name="screenshot" accept="image/*" className="text-sm" />
      </div>
      {error && <p className="text-xs text-danger sm:col-span-4">{error}</p>}
      <button
        type="submit"
        disabled={uploading}
        className="rounded-lg bg-[var(--huis-accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 sm:col-span-4 sm:w-fit"
      >
        {uploading ? "Opslaan…" : "Opslaan"}
      </button>
    </form>
  );
}
