import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, checkUpload } from "./uploadRules";

describe("checkUpload", () => {
  it("laat gewone foto's en documenten toe", () => {
    for (const name of ["bon.jpg", "Contract 2026.PDF", "tekening.png", "begroting.xlsx", "foto.heic", "notities.txt", "bestand"]) {
      expect(checkUpload({ name, size: 1_000_000 })).toBeNull();
    }
  });

  it("weigert programma's, scripts en webpagina's, ook in hoofdletters", () => {
    for (const name of ["setup.exe", "script.JS", "pagina.html", "plaatje.svg", "factuur.pdf.exe", "x.bat"]) {
      expect(checkUpload({ name, size: 100 })).toMatch(/kunnen niet worden geüpload/);
    }
  });

  it("weigert te grote bestanden", () => {
    expect(checkUpload({ name: "film.mp4", size: MAX_UPLOAD_BYTES + 1 })).toMatch(/te groot/);
    expect(checkUpload({ name: "film.mp4", size: MAX_UPLOAD_BYTES })).toBeNull();
  });
});
