import ExcelJS from "exceljs";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getExportData, type ColumnType } from "../data";

export const runtime = "nodejs";

function toExcelValue(value: unknown, type: ColumnType) {
  if (value == null || value === "") return null;
  if (type === "currency" || type === "number") return Number(value);
  if (type === "date") return new Date(String(value));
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

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Stekkie";
  workbook.created = new Date();

  for (const section of sections) {
    const sheet = workbook.addWorksheet(section.label.slice(0, 31));
    sheet.columns = section.columns.map((c) => ({ header: c.label, key: c.key, width: 22 }));
    sheet.getRow(1).font = { bold: true };

    for (const row of section.rows) {
      sheet.addRow(
        Object.fromEntries(section.columns.map((c) => [c.key, toExcelValue(row[c.key], c.type)])),
      );
    }

    section.columns.forEach((c, i) => {
      const col = sheet.getColumn(i + 1);
      if (c.type === "currency") col.numFmt = "€ #,##0.00";
      if (c.type === "date") col.numFmt = "dd-mm-yyyy";
    });
  }

  if (sections.length === 0) {
    workbook.addWorksheet("Export");
  }

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="mijn-huisje-export.xlsx"',
    },
  });
}
