import { PDFDocument } from "pdf-lib";
import { type NextRequest, NextResponse } from "next/server";
import { formatCurrency } from "@/lib/format";
import { monthlyAmount } from "@/lib/budget";
import { createClient } from "@/lib/supabase/server";
import { createPdfDrawer } from "../pdfHelpers";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Niet ingelogd.", { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const year = params.get("year") ?? String(new Date().getFullYear());
  const rente = Number(params.get("rente") ?? 0);
  const woz = Number(params.get("woz") ?? 0);

  const [wonenSections, aankoopkosten] = await Promise.all([
    supabase.from("budget_sections").select("id").eq("role", "wonen"),
    supabase
      .from("build_costs")
      .select("amount")
      .eq("category", "Aankoopkosten")
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`),
  ]);

  const wonenSectionIds = (wonenSections.data ?? []).map((s) => s.id);
  const wonenItems =
    wonenSectionIds.length > 0
      ? await supabase.from("budget_items").select("amount, frequency").in("section_id", wonenSectionIds)
      : { data: [] };

  const wonenPerMaand = (wonenItems.data ?? []).reduce(
    (sum, item) => sum + monthlyAmount(Number(item.amount), item.frequency),
    0,
  );
  const wonenPerJaar = wonenPerMaand * 12;
  const eenmaligeKostenDitJaar = (aankoopkosten.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0);

  const pdf = await PDFDocument.create();
  const { drawLine } = await createPdfDrawer(pdf);

  drawLine("Mijn huisje — gegevens voor de belastingaangifte", { bold: true, size: 16 });
  drawLine(`Jaar ${year}`);
  drawLine("");
  drawLine("Dit is geen belastingadvies en berekent geen aftrekbare bedragen.", { size: 9 });
  drawLine("Gebruik deze cijfers als aanvulling bij je eigen aangifte.", { size: 9 });
  drawLine("");
  drawLine("Handmatig ingevuld", { bold: true, size: 12 });
  drawLine(`Betaalde hypotheekrente ${year}: ${formatCurrency(rente)}`);
  drawLine(`WOZ-waarde: ${formatCurrency(woz)}`);
  drawLine("");
  drawLine("Uit Mijn huisje", { bold: true, size: 12 });
  drawLine(`Woonlasten per maand (huidig ingesteld): ${formatCurrency(wonenPerMaand)}`);
  drawLine(`Woonlasten op jaarbasis (geschat, o.b.v. huidige maandlasten): ${formatCurrency(wonenPerJaar)}`);
  drawLine(`Eenmalige kosten in ${year} (notaris, NHG, e.d.): ${formatCurrency(eenmaligeKostenDitJaar)}`);

  const bytes = await pdf.save();

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="belastingjaaroverzicht-${year}.pdf"`,
    },
  });
}
