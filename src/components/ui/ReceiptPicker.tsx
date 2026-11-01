"use client";

import { useEffect, useRef, useState } from "react";

const MAX_SIZE = 1800;

// Camerafoto's zijn vaak 5–10 MB; verkleinen houdt uploaden snel en de opslag klein, terwijl een
// bonnetje er nog prima leesbaar op blijft. Bij elke fout valt het terug op het originele bestand.
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.\w+$/, "") || "scan"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function ReceiptPicker({
  label = "Bewijs (bonnetje / factuur)",
  hint,
  onChange,
  incoming = null,
}: {
  label?: string;
  hint?: string;
  onChange: (file: File | null) => void;
  /** Een bestand dat al klaarstaat (bijvoorbeeld een foto die naar Stekkie is gedeeld). */
  incoming?: File | null;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ name: string; preview: string | null } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const original = e.target.files?.[0];
    e.target.value = "";
    if (original) await accept(original);
  }

  async function accept(original: File) {
    setBusy(true);
    const file = await shrinkImage(original);
    setBusy(false);
    if (picked?.preview) URL.revokeObjectURL(picked.preview);
    setPicked({
      name: file.name,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    });
    onChange(file);
  }

  useEffect(() => {
    if (incoming) void accept(incoming);
    // Alleen als er een nieuw bestand binnenkomt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  function clear() {
    if (picked?.preview) URL.revokeObjectURL(picked.preview);
    setPicked(null);
    onChange(null);
  }

  const buttonClass =
    "rounded-lg border border-border px-3 py-2 text-sm text-foreground transition hover:bg-black/5 disabled:opacity-50";

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => cameraRef.current?.click()} className={buttonClass}>
          Scan met camera
        </button>
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={buttonClass}>
          Kies foto of pdf
        </button>
        {busy && <span className="text-xs text-muted">Bezig met verwerken…</span>}
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={handlePick} className="hidden" />
      <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handlePick} className="hidden" />
      {picked && (
        <div className="flex items-center gap-3 rounded-lg bg-black/5 p-2">
          {picked.preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picked.preview} alt="Gescand bewijs" className="h-16 w-16 rounded object-cover" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded bg-surface text-xs text-muted">PDF</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-foreground">{picked.name}</p>
            <p className="text-xs text-muted">Wordt bij opslaan als bewijs toegevoegd.</p>
          </div>
          <button type="button" onClick={clear} className="shrink-0 text-xs text-muted hover:text-danger">
            Verwijderen
          </button>
        </div>
      )}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
