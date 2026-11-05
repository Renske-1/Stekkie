import { PDFDocument } from "pdf-lib";
import { type NextRequest, NextResponse } from "next/server";
import { formatCurrency, todayISO } from "@/lib/format";
import { averageMonthly } from "@/lib/budget";
import { createClient } from "@/lib/supabase/server";
import { groupDeductible } from "@/lib/deductible";
import { createPdfDrawer } from "../pdfHelpers";

/** Het standaardlettertype van de PDF kent geen emoji of vreemde tekens; die vervangen we door een vraagteken. */
const safe = (text: string) => text.replace(/[^\x20-\x7E\u00A0-\u00FF\u20AC]/g, "?");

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
  // Het jaar komt in de bestandsnaam en de PDF terecht, dus alleen een echt jaartal toestaan.
  const requestedYear = params.get("year") ?? "";
  const year = /^\d{4}$/.test(requestedYear) ? requestedYear : todayISO().slice(0, 4);
  const toAmount = (value: string | null) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  const rente = toAmount(params.get("rente"));
  const woz = toAmount(params.get("woz"));

  const [wonenSections, aankoopkosten, aftrekbaar] = await Promise.all([
    supabase.from("budget_sections").select("id").eq("role", "wonen"),
    supabase
      .from("build_costs")
      .select("amount")
      .eq("category", "Aankoopkosten")
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`),
    supabase
      .from("unexpected_costs")
      .select("date, description, amount, deductible")
      .not("deductible", "is", null)
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`)
      .order("date"),
  ]);

  const wonenSectionIds = (wonenSections.data ?? []).map((s) => s.id);
  const wonenItems =
    wonenSectionIds.length > 0
      ? await supabase.from("budget_items")
          .select("amount, frequency, months")
          .in("section_id", wonenSectionIds)
          .eq("is_estimate", false)
      : { data: [] };

  const wonenPerMaand = (wonenItems.data ?? []).reduce(
    (sum, item) => sum + averageMonthly(item),
    0,
  );
  const wonenPerJaar = wonenPerMaand * 12;
  const eenmaligeKostenDitJaar = (aankoopkosten.data ?? []).reduce((sum, r) => sum + Number(r.amount), 0);

  const pdf = await PDFDocument.create();
  const { drawLine } = await createPdfDrawer(pdf);

  drawLine("Stekkie — gegevens voor de belastingaangifte", { bold: true, size: 16 });
  drawLine(`Jaar ${year}`);
  drawLine("");
  drawLine("Dit is geen belastingadvies en berekent geen aftrekbare bedragen.", { size: 9 });
  drawLine("Gebruik deze cijfers als aanvulling bij je eigen aangifte.", { size: 9 });
  drawLine("");
  drawLine("Handmatig ingevuld", { bold: true, size: 12 });
  drawLine(`Betaalde hypotheekrente ${year}: ${formatCurrency(rente)}`);
  drawLine(`WOZ-waarde: ${formatCurrency(woz)}`);
  drawLine("");
  drawLine("Uit Stekkie", { bold: true, size: 12 });
  drawLine(`Woonlasten per maand (huidig ingesteld): ${formatCurrency(wonenPerMaand)}`);
  drawLine(`Woonlasten op jaarbasis (geschat, o.b.v. huidige maandlasten): ${formatCurrency(wonenPerJaar)}`);
  drawLine(`Eenmalige kosten in ${year} (notaris, NHG, e.d.): ${formatCurrency(eenmaligeKostenDitJaar)}`);

  // Uitgaven die je in het Huishoudboekje als aftrekbaar hebt gemarkeerd.
  const groups = groupDeductible((aftrekbaar.data ?? []) as { date: string; description: string | null; amount: number; deductible: string | null }[]);
  drawLine("");
  drawLine("Uitgaven die je als aftrekbaar hebt gemarkeerd", { bold: true, size: 12 });
  if (groups.length === 0) {
    drawLine(`Je hebt in ${year} geen uitgaven gemarkeerd.`, { size: 10 });
  } else {
    drawLine("Of iets echt aftrekbaar is, en hoeveel, hangt van jouw situatie af. Controleer dat bij de Belastingdienst.", { size: 9 });
    for (const group of groups) {
      drawLine("");
      drawLine(`${group.label}: ${formatCurrency(group.total)}`, { bold: true });
      for (const row of group.rows) {
        drawLine(safe(`${row.date}  ${row.description ?? "Zonder omschrijving"}  ${formatCurrency(Number(row.amount))}`), { size: 10 });
      }
    }
  }

  const bytes = await pdf.save();

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="belastingjaaroverzicht-${year}.pdf"`,
    },
  });
}
