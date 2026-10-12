"use client";

// Tekstherkenning voor bonnetjes, helemaal in de browser: de foto verlaat het apparaat niet. De
// herkenner en de taaldata komen van onze eigen server (public/ocr, zie
// scripts/copy-ocr-assets.mjs) en worden na de eerste keer door de browser bewaard.

const MAX_SIDE = 2200;
const MIN_SIDE = 1400;

/** Maakt de foto beter leesbaar: groter genoeg, grijs en met meer contrast. */
async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const longest = Math.max(bitmap.width, bitmap.height);
  const scale = longest > MAX_SIDE ? MAX_SIDE / longest : longest < MIN_SIDE ? Math.min(2, MIN_SIDE / longest) : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Geen afbeelding beschikbaar.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = image.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < px.length; i += 4) {
    const gray = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = px[i + 1] = px[i + 2] = gray;
    if (gray < min) min = gray;
    if (gray > max) max = gray;
  }
  // Rekt de helderheid uit over het hele bereik, zodat een flets bonnetje er scherper uitziet.
  const range = Math.max(1, max - min);
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.round(((px[i] - min) / range) * 255);
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(image, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Foto verwerken mislukt.");
  return blob;
}

/** Leest de tekst van een bonnetje. `onProgress` krijgt een getal van 0 tot 1. */
export async function readReceiptText(file: File, onProgress?: (fraction: number) => void): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Alleen foto's kunnen gelezen worden.");

  const image = await prepareImage(file);
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr/lang",
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.(m.progress);
    },
  });

  try {
    await worker.setParameters({ tessedit_pageseg_mode: "4" as never, preserve_interword_spaces: "1" });
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
