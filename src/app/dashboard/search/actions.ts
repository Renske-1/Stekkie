"use server";

import { createClient } from "@/lib/supabase/server";

export type SearchResult = { category: string; label: string; href: string };

export async function searchAll(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const supabase = await createClient();
  const like = `%${q}%`;

  const [
    purchases,
    buildCosts,
    gifts,
    documents,
    photos,
    planningTasks,
    inspirations,
    budgetItems,
    extraIncome,
    unexpectedCosts,
    agenda,
  ] = await Promise.all([
    supabase.from("purchases").select("id, item").ilike("item", like).limit(5),
    supabase.from("build_costs").select("id, description").ilike("description", like).limit(5),
    supabase.from("gifts").select("id, arranged_by").ilike("arranged_by", like).limit(5),
    supabase.from("documents").select("id, name").ilike("name", like).limit(5),
    supabase.from("photos").select("id, caption").ilike("caption", like).limit(5),
    supabase.from("planning_tasks").select("id, name").ilike("name", like).limit(5),
    supabase.from("inspirations").select("id, note").ilike("note", like).limit(5),
    supabase.from("budget_items").select("id, name").ilike("name", like).limit(5),
    supabase.from("extra_income").select("id, note").ilike("note", like).limit(5),
    supabase.from("unexpected_costs").select("id, description, kind, date").ilike("description", like).limit(5),
    supabase.from("calendar_events").select("id, title, date").ilike("title", like).limit(5),
  ]);

  const encodedQ = encodeURIComponent(q);
  const results: SearchResult[] = [];

  for (const row of purchases.data ?? []) {
    results.push({ category: "Aankopen", label: row.item, href: `/dashboard/aankopen?q=${encodedQ}` });
  }
  for (const row of buildCosts.data ?? []) {
    results.push({ category: "Kosten", label: row.description ?? "", href: "/dashboard/kosten" });
  }
  for (const row of gifts.data ?? []) {
    results.push({
      category: "Schenkingen",
      label: `Geregeld door ${row.arranged_by}`,
      href: "/dashboard/schenkingen",
    });
  }
  for (const row of documents.data ?? []) {
    results.push({ category: "Documenten", label: row.name, href: "/dashboard/documenten" });
  }
  for (const row of photos.data ?? []) {
    results.push({ category: "Bouwfoto's", label: row.caption ?? "", href: "/dashboard/fotos" });
  }
  for (const row of planningTasks.data ?? []) {
    results.push({ category: "Planning", label: row.name, href: "/dashboard/planning" });
  }
  for (const row of inspirations.data ?? []) {
    results.push({ category: "Inspiratie", label: row.note ?? "", href: "/dashboard/inspiratie" });
  }
  for (const row of budgetItems.data ?? []) {
    results.push({ category: "Vast budget", label: row.name, href: "/dashboard/budget" });
  }
  for (const row of extraIncome.data ?? []) {
    results.push({ category: "Extra inkomsten", label: row.note ?? "", href: "/dashboard/extra-inkomsten" });
  }
  for (const row of unexpectedCosts.data ?? []) {
    results.push(
      row.kind === "boekje"
        ? { category: "Huishoudboekje", label: row.description ?? "", href: `/dashboard/huishoudboekje?maand=${String(row.date).slice(0, 7)}` }
        : { category: "Overige uitgaven", label: row.description ?? "", href: "/dashboard/onvoorzien" },
    );
  }
  for (const row of agenda.data ?? []) {
    results.push({
      category: "Agenda",
      label: row.title,
      href: `/dashboard/agenda?maand=${String(row.date).slice(0, 7)}`,
    });
  }

  return results;
}
