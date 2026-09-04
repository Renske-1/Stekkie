import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { type NextRequest, NextResponse } from "next/server";
import { formatCurrency, formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getExportData, type ColumnType } from "../data";

export const runtime = "nodejs";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 50;
const LINE_HEIGHT = 16;

function formatCell(value: unknown, type: ColumnType): string {
  if (value == null || value === "") return "-";
  if (type === "currency") return formatCurrency(Number(value));
  if (type === "date") return formatDate(String(value));
  return String(value);
}

function wrapText(text: string, maxWidth: number, size: number, font: PDFFont): string[] {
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

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Niet ingelogd.", { status: 401 });
  }

  const sectionKeys = request.nextUrl.searchParams.getAll("section");
  const sections = await getExportData(sectionKeys);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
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

  drawLine("Mijn huisje — export", { bold: true, size: 16 });
  drawLine(new Intl.DateTimeFormat("nl-NL", { dateStyle: "long" }).format(new Date()));

  const maxTextWidth = PAGE_WIDTH - MARGIN * 2;

  for (const section of sections) {
    y -= LINE_HEIGHT;
    ensureSpace(LINE_HEIGHT * 2);
    drawLine(section.label, { bold: true, size: 13 });

    if (section.rows.length === 0) {
      drawLine("Geen gegevens.", { size: 10 });
      continue;
    }

    for (const row of section.rows) {
      const parts = section.columns.map((c) => `${c.label}: ${formatCell(row[c.key], c.type)}`);
      const line = parts.join("   ·   ");
      for (const wrapped of wrapText(line, maxTextWidth, 10, font)) {
        drawLine(wrapped, { size: 10 });
      }
    }
  }

  const bytes = await pdf.save();

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="mijn-huisje-export.pdf"',
    },
  });
}
