"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import type { FeatureGroup, SiteContent } from "@/lib/siteContent";
import { removeHeroImage, setHeroImage, updateSiteContent } from "./actions";
import LandingPreview from "./LandingPreview";

type GroupDraft = { title: string; color: FeatureGroup["color"]; itemsText: string };

function toDrafts(groups: FeatureGroup[]): GroupDraft[] {
  return groups.map((g) => ({ title: g.title, color: g.color, itemsText: g.items.join("\n") }));
}

export default function LandingContentForm({ content }: { content: SiteContent }) {
  const [heroTitle, setHeroTitle] = useState(content.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(content.heroSubtitle);
  const [groups, setGroups] = useState<GroupDraft[]>(toDrafts(content.featureGroups));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedJustNow, setSavedJustNow] = useState(false);

  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(content.heroImageUrl);
  const [showPreview, setShowPreview] = useState(false);

  const previewFeatureGroups: FeatureGroup[] = groups.map((g) => ({
    title: g.title,
    color: g.color,
    items: g.itemsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  }));

  function handleImagePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPreviewImageUrl(file ? URL.createObjectURL(file) : content.heroImageUrl);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSavedJustNow(false);
    setSaving(true);
    try {
      const featureGroups: FeatureGroup[] = groups.map((g) => ({
        title: g.title,
        color: g.color,
        items: g.itemsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      }));

      const meta = new FormData();
      meta.set("hero_title", heroTitle);
      meta.set("hero_subtitle", heroSubtitle);
      meta.set("feature_groups", JSON.stringify(featureGroups));
      await updateSiteContent(meta);
      setSavedJustNow(true);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  async function handleImageUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setImageError(null);
    const form = e.currentTarget;
    const file = new FormData(form).get("hero_image");

    if (!(file instanceof File) || file.size === 0) {
      setImageError("Kies eerst een foto.");
      return;
    }

    setImageUploading(true);
    try {
      const path = await uploadFile("site-content", "", file);
      await setHeroImage(path);
      form.reset();
    } catch (err) {
      setImageError(actionErrorMessage(err, "Uploaden mislukt."));
    } finally {
      setImageUploading(false);
    }
  }

  async function handleImageRemove() {
    setImageError(null);
    setImageUploading(true);
    try {
      await removeHeroImage();
    } catch (err) {
      setImageError(actionErrorMessage(err, "Verwijderen mislukt."));
    } finally {
      setImageUploading(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-medium text-foreground">Landingspagina</h2>
      <p className="mb-4 text-xs text-muted">
        De inhoud van de openbare pagina die bezoekers zien vóórdat ze inloggen.
      </p>

      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="flex items-center gap-2 text-xs font-medium text-muted hover:text-foreground"
        >
          {showPreview ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.5A9.9 9.9 0 0 1 12 5c5 0 9 4 10 7-.3 1-1 2.2-2 3.3M6.3 6.7C4.4 8 3 9.9 2 12c1 3 5 7 10 7 1.2 0 2.3-.2 3.4-.6"
              />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
          {showPreview ? "Voorbeeld verbergen" : "Voorbeeld tonen"}
        </button>

        {showPreview && (
          <div className="mt-3">
            <LandingPreview
              heroTitle={heroTitle}
              heroSubtitle={heroSubtitle}
              heroImageUrl={previewImageUrl}
              featureGroups={previewFeatureGroups}
            />
            <p className="mt-2 text-xs text-muted">
              Dit voorbeeld werkt live mee terwijl je hieronder typt — je hoeft niet eerst op te slaan.
            </p>
          </div>
        )}
      </div>

      <div className="mb-6 border-b border-border pb-6">
        <p className="mb-2 text-xs font-medium text-foreground">Foto naast de hoofdtekst</p>
        {content.heroImageUrl && (
          <div className="mb-3 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.heroImageUrl} alt="Huidige foto op de landingspagina" className="h-20 w-32 rounded-lg object-cover" />
            <button
              type="button"
              onClick={handleImageRemove}
              disabled={imageUploading}
              className="text-xs text-muted hover:text-danger disabled:opacity-60"
            >
              Verwijderen (terug naar standaardfoto)
            </button>
          </div>
        )}
        <form onSubmit={handleImageUpload} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="file" name="hero_image" accept="image/*" onChange={handleImagePicked} className="text-sm" />
          <Button type="submit" disabled={imageUploading} variant="secondary" className="sm:w-fit">
            {imageUploading ? "Bezig…" : content.heroImageUrl ? "Vervangen" : "Uploaden"}
          </Button>
        </form>
        {imageError && <p className="mt-2 text-xs text-danger">{imageError}</p>}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input label="Hoofdtitel" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} required />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted">Tekst eronder</label>
          <textarea
            value={heroSubtitle}
            onChange={(e) => setHeroSubtitle(e.target.value)}
            rows={3}
            required
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
          />
        </div>

        {groups.map((group, i) => (
          <div key={i} className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-3">
            <Input
              label="Kaartnaam"
              value={group.title}
              onChange={(e) => {
                const next = [...groups];
                next[i] = { ...next[i], title: e.target.value };
                setGroups(next);
              }}
              required
            />
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-xs text-muted">Bullet-punten (één per regel)</label>
              <textarea
                value={group.itemsText}
                onChange={(e) => {
                  const next = [...groups];
                  next[i] = { ...next[i], itemsText: e.target.value };
                  setGroups(next);
                }}
                rows={5}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]"
              />
            </div>
          </div>
        ))}

        {error && <p className="text-xs text-danger">{error}</p>}
        {savedJustNow && !error && <p className="text-xs text-success">Opgeslagen.</p>}
        <Button type="submit" disabled={saving} className="w-fit">
          {saving ? "Bezig…" : "Opslaan"}
        </Button>
      </form>
    </div>
  );
}
