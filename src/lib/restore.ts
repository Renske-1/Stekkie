/** Wat er uit een back-up terug te zetten is. De tabellen staan in de volgorde waarin ze naar elkaar verwijzen. */
export const RESTORE_PARTS = [
  { key: "budget", label: "Vast budget en potjes", tables: ["budget_sections", "budget_items", "reserve_pots", "reserve_entries", "shared_expenses"] },
  { key: "uitgaven", label: "Huishoudboekje en bankregels", tables: ["unexpected_costs", "bank_transactions", "bank_rules"] },
  { key: "sparen", label: "Sparen", tables: ["savings_goals", "savings_buckets", "savings_bucket_entries"] },
  { key: "inkomsten", label: "Extra inkomsten en schenkingen", tables: ["extra_income", "gifts"] },
  { key: "huis", label: "Bouw, inrichting en onderhoud", tables: ["planning_tasks", "build_costs", "purchases", "maintenance_tasks", "contractors"] },
  { key: "eten", label: "Boodschappen, weekmenu en recepten", tables: ["shopping_items", "meal_plan", "recipes"] },
  { key: "agenda", label: "Agenda en verjaardagen", tables: ["calendar_events", "calendar_feeds", "birthdays"] },
  { key: "taken", label: "Taken, contracten en meterstanden", tables: ["household_tasks", "contracts", "meter_readings"] },
  { key: "auto", label: "Auto", tables: ["vehicles", "vehicle_maintenance"] },
  { key: "noodmap", label: "Noodmap", tables: ["noodmap_items"] },
  { key: "bestanden", label: "Documenten en foto's (zonder de bestanden zelf)", tables: ["document_folders", "documents", "photos", "inspirations"] },
] as const;

/** Bewust niet terug te zetten: accounts en rechten, de kinderen, instellingen en de landingspagina. */
export const NOT_RESTORED = [
  "household_split", "house_settings", "household_settings", "household_members", "noodmap_viewers", "site_content",
  "kid_profiles", "kid_transactions", "kid_goals", "kid_goal_deposits", "kid_subscriptions", "kid_birthdays", "kid_events",
];

export type Row = Record<string, unknown> & { id: string; user_id: string };
export type RestorePartPreview = { key: string; label: string; missing: number; changed: number };

/** Jsonb bewaart de volgorde van sleutels niet, dus vergelijken we op inhoud. */
function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return a === b;
  const keys = Object.keys(a);
  return Array.isArray(a) === Array.isArray(b) && keys.length === Object.keys(b).length && keys.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/** De rijen van dit huishouden die nu ontbreken, en die nu anders zijn dan in de back-up. */
export function compareRows(backup: unknown, live: Row[], ownerId: string): { missing: Row[]; changed: Row[] } {
  const rows = (Array.isArray(backup) ? backup : []).filter((r): r is Row => typeof r?.id === "string" && r.user_id === ownerId);
  const liveById = new Map(live.map((r) => [r.id, r]));
  return {
    missing: rows.filter((r) => !liveById.has(r.id)),
    // Kolommen die er later bij zijn gekomen of zijn verdwenen, tellen niet als wijziging.
    changed: rows.filter((r) => {
      const now = liveById.get(r.id);
      return now !== undefined && Object.keys(r).some((k) => k in now && !sameValue(r[k], now[k]));
    }),
  };
}
