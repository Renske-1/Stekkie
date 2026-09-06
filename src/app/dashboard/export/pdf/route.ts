import { PDFDocument } from "pdf-lib";
import { type NextRequest, NextResponse } from "next/server";
import { formatCurrency, formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getExportData, type ColumnType } from "../data";
import { createPdfDrawer, wrapText } from "../pdfHelpers";

export const runtime = "nodejs";

function formatCell(value: unknown, type: ColumnType): string {
  if (value == null || value === "") return "-";
  if (type === "currency") return formatCurrency(Number(value));
  if (type === "date") return formatDate(String(value));
  return String(value);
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
  const { drawLine, font, maxTextWidth } = await createPdfDrawer(pdf);

  drawLine("Mijn huisje — export", { bold: true, size: 16 });
  drawLine(new Intl.DateTimeFormat("nl-NL", { dateStyle: "long" }).format(new Date()));

  for (const section of sections) {
    drawLine("");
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
