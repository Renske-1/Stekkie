import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

export const PAGE_WIDTH = 595.28;
export const PAGE_HEIGHT = 841.89;
export const MARGIN = 50;
export const LINE_HEIGHT = 16;

export function wrapText(text: string, maxWidth: number, size: number, font: PDFFont): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(test, size) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Gedeelde tekenlogica voor de export-PDF's: lettertypes, paginabeheer en een simpele drawLine-helper. */
export async function createPdfDrawer(pdf: PDFDocument) {
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  function ensureSpace(needed: number) {
    if (y - needed < MARGIN) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  }

  function drawLine(text: string, options: { bold?: boolean; size?: number } = {}) {
    const size = options.size ?? 11;
    ensureSpace(LINE_HEIGHT);
    page.drawText(text, {
      x: MARGIN,
      y,
      size,
      font: options.bold ? boldFont : font,
      color: rgb(0.14, 0.16, 0.12),
    });
    y -= LINE_HEIGHT;
  }

  return { font, boldFont, drawLine, maxTextWidth: PAGE_WIDTH - MARGIN * 2 };
}
