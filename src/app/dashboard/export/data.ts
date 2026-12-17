import { createClient } from "@/lib/supabase/server";

export type ColumnType = "text" | "number" | "currency" | "date";

export type ExportColumn = { key: string; label: string; type: ColumnType };

export type ExportSection = {
  key: string;
  label: string;
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
};

type SectionDef = {
  label: string;
  table: string;
  select: string;
  orderBy: string;
  /** Rijen in de prullenbak (deleted_at gevuld) overslaan. */
  skipDeleted?: boolean;
  columns: ExportColumn[];
};

const SECTION_DEFS: Record<string, SectionDef> = {
  kosten: {
    label: "Bouwkosten",
    table: "build_costs",
    select: "date, category, description, amount, status",
    orderBy: "date",
    columns: [
      { key: "date", label: "Datum", type: "date" },
      { key: "category", label: "Categorie", type: "text" },
      { key: "description", label: "Omschrijving", type: "text" },
      { key: "amount", label: "Bedrag", type: "currency" },
      { key: "status", label: "Status", type: "text" },
    ],
  },
  onvoorzien: {
    label: "Overige uitgaven en huishoudboekje",
    table: "unexpected_costs",
    select: "date, category, description, amount",
    orderBy: "date",
    columns: [
      { key: "date", label: "Datum", type: "date" },
      { key: "category", label: "Categorie", type: "text" },
      { key: "description", label: "Omschrijving", type: "text" },
      { key: "amount", label: "Bedrag", type: "currency" },
    ],
  },
  aankopen: {
    label: "Inrichting",
    table: "purchases",
    select: "floor, room, category, item, amount_now, amount_later, paid_amount",
    orderBy: "created_at",
    columns: [
      { key: "floor", label: "Verdieping", type: "text" },
      { key: "room", label: "Kamer", type: "text" },
      { key: "category", label: "Categorie", type: "text" },
      { key: "item", label: "Item", type: "text" },
      { key: "amount_now", label: "Nu", type: "currency" },
      { key: "amount_later", label: "Later", type: "currency" },
      { key: "paid_amount", label: "Betaald", type: "currency" },
    ],
  },
  schenkingen: {
    label: "Schenkingen",
    table: "gifts",
    select: "date, amount, status, arranged_by",
    orderBy: "date",
    columns: [
      { key: "date", label: "Datum", type: "date" },
      { key: "amount", label: "Bedrag", type: "currency" },
      { key: "status", label: "Status", type: "text" },
      { key: "arranged_by", label: "Geregeld door", type: "text" },
    ],
  },
  spaardoelen: {
    label: "Spaardoelen",
    table: "savings_goals",
    select: "month, start_balance, monthly_goal, end_balance",
    orderBy: "month",
    columns: [
      { key: "month", label: "Maand", type: "date" },
      { key: "start_balance", label: "Beginsaldo", type: "currency" },
      { key: "monthly_goal", label: "Doel per maand", type: "currency" },
      { key: "end_balance", label: "Eindsaldo", type: "currency" },
    ],
  },
  "extra-inkomsten": {
    label: "Extra inkomsten",
    table: "extra_income",
    select: "week_start, amount, hours, note",
    orderBy: "week_start",
    columns: [
      { key: "week_start", label: "Week van", type: "date" },
      { key: "amount", label: "Bedrag", type: "currency" },
      { key: "hours", label: "Uren", type: "text" },
      { key: "note", label: "Notitie", type: "text" },
    ],
  },
  planning: {
    label: "Planning",
    table: "planning_tasks",
    select: "name, contractor, start_date, end_date, status, notes",
    orderBy: "start_date",
    columns: [
      { key: "name", label: "Naam", type: "text" },
      { key: "contractor", label: "Vakman / bedrijf", type: "text" },
      { key: "start_date", label: "Startdatum", type: "date" },
      { key: "end_date", label: "Einddatum", type: "date" },
      { key: "status", label: "Status", type: "text" },
      { key: "notes", label: "Notities", type: "text" },
    ],
  },
  budget: {
    label: "Vast budget",
    table: "budget_items",
    select: "section_id, name, amount, frequency",
    orderBy: "created_at",
    columns: [
      { key: "section", label: "Categorie", type: "text" },
      { key: "name", label: "Naam", type: "text" },
      { key: "amount", label: "Bedrag", type: "currency" },
      { key: "frequency", label: "Frequentie", type: "text" },
    ],
  },
  documenten: {
    label: "Documenten",
    table: "documents",
    select: "name, created_at",
    orderBy: "created_at",
    skipDeleted: true,
    columns: [
      { key: "name", label: "Bestand", type: "text" },
      { key: "created_at", label: "Toegevoegd op", type: "date" },
    ],
  },
  verjaardagen: {
    label: "Verjaardagen",
    table: "birthdays",
    select: "name, day, month, birth_year, gift_budget, gift_idea",
    orderBy: "month",
    columns: [
      { key: "name", label: "Naam", type: "text" },
      { key: "day", label: "Dag", type: "number" },
      { key: "month", label: "Maand", type: "number" },
      { key: "birth_year", label: "Geboortejaar", type: "number" },
      { key: "gift_budget", label: "Cadeaubudget", type: "currency" },
      { key: "gift_idea", label: "Cadeau-idee", type: "text" },
    ],
  },
  energie: {
    label: "Energie (meterstanden)",
    table: "meter_readings",
    select: "date, kind, reading",
    orderBy: "date",
    columns: [
      { key: "date", label: "Datum", type: "date" },
      { key: "kind", label: "Meter", type: "text" },
      { key: "reading", label: "Stand", type: "number" },
    ],
  },
  auto: {
    label: "Auto",
    table: "vehicles",
    select: "name, license_plate, apk_date, insurer, insurance_renewal, road_tax, notes",
    orderBy: "created_at",
    columns: [
      { key: "name", label: "Auto", type: "text" },
      { key: "license_plate", label: "Kenteken", type: "text" },
      { key: "apk_date", label: "APK tot", type: "date" },
      { key: "insurer", label: "Verzekeraar", type: "text" },
      { key: "insurance_renewal", label: "Verzekering verlengt op", type: "date" },
      { key: "road_tax", label: "Wegenbelasting per kwartaal", type: "currency" },
      { key: "notes", label: "Notities", type: "text" },
    ],
  },
  "auto-onderhoud": {
    label: "Auto-onderhoud",
    table: "vehicle_maintenance",
    select: "vehicle_id, date, description, mileage, amount",
    orderBy: "date",
    columns: [
      { key: "vehicle", label: "Auto", type: "text" },
      { key: "date", label: "Datum", type: "date" },
      { key: "description", label: "Omschrijving", type: "text" },
      { key: "mileage", label: "Kilometerstand", type: "number" },
      { key: "amount", label: "Bedrag", type: "currency" },
    ],
  },
  inspiratie: {
    label: "Ideeën",
    table: "inspirations",
    select: "platform, url, category, note, created_at",
    orderBy: "created_at",
    columns: [
      { key: "platform", label: "Platform", type: "text" },
      { key: "url", label: "Link", type: "text" },
      { key: "category", label: "Categorie", type: "text" },
      { key: "note", label: "Notitie", type: "text" },
      { key: "created_at", label: "Toegevoegd op", type: "date" },
    ],
  },
};

export const EXPORT_SECTIONS = Object.entries(SECTION_DEFS).map(([key, def]) => ({
  key,
  label: def.label,
}));

export async function getExportData(sectionKeys: string[]): Promise<ExportSection[]> {
  const validKeys = sectionKeys.filter((key) => Object.hasOwn(SECTION_DEFS, key));
  const supabase = await createClient();

  const results = await Promise.all(
    validKeys.map((key) => {
      const def = SECTION_DEFS[key];
      const query = supabase.from(def.table).select(def.select).order(def.orderBy, { ascending: true });
      return def.skipDeleted ? query.is("deleted_at", null) : query;
    }),
  );

  const sections = validKeys.map((key, i) => {
    const def = SECTION_DEFS[key];
    return {
      key,
      label: def.label,
      columns: def.columns,
      rows: (results[i].data ?? []) as unknown as Record<string, unknown>[],
    };
  });

  const budgetSection = sections.find((s) => s.key === "budget");
  if (budgetSection && budgetSection.rows.length > 0) {
    const { data: budgetSections } = await supabase.from("budget_sections").select("id, label");
    const labelById = new Map((budgetSections ?? []).map((s) => [s.id, s.label]));
    budgetSection.rows = budgetSection.rows.map((row) => ({
      ...row,
      section: labelById.get(row.section_id as string) ?? "",
    }));
  }

  const maintenanceSection = sections.find((s) => s.key === "auto-onderhoud");
  if (maintenanceSection && maintenanceSection.rows.length > 0) {
    const { data: vehicles } = await supabase.from("vehicles").select("id, name");
    const nameById = new Map((vehicles ?? []).map((v) => [v.id, v.name]));
    maintenanceSection.rows = maintenanceSection.rows.map((row) => ({
      ...row,
      vehicle: nameById.get(row.vehicle_id as string) ?? "",
    }));
  }

  return sections;
}
