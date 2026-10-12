import type { SupabaseClient } from "@supabase/supabase-js";
import type { KidDeposit, KidGoal, KidTransaction } from "./kids";

export type KidBirthday = {
  id: string;
  kid_id: string;
  name: string;
  birth_month: number;
  birth_day: number;
  birth_year: number | null;
  gift_idea: string | null;
  budget: number | null;
};

export type KidSubscription = {
  id: string;
  kid_id: string;
  name: string;
  emoji: string;
  amount: number;
  period: "week" | "maand" | "jaar";
  note: string | null;
};

export type KidEvent = {
  id: string;
  kid_id: string;
  title: string;
  date: string;
  end_date: string | null;
  all_day: boolean;
  start_time: string | null;
  end_time: string | null;
  note: string | null;
  shared: boolean;
};

export type KidData = {
  transactions: KidTransaction[];
  deposits: KidDeposit[];
  goals: KidGoal[];
  subscriptions: KidSubscription[];
  birthdays: KidBirthday[];
  events: KidEvent[];
};

const num = (v: unknown) => Number(v);

/**
 * Alle gegevens van één of meer kinderen. Dezelfde functie dient voor het kind zelf en voor de ouders; wat
 * er teruggegeven wordt bepaalt de database (RLS) aan de hand van wie er is ingelogd.
 */
export async function loadKidData(supabase: SupabaseClient, kidIds?: string[]): Promise<KidData> {
  const scoped = <T extends { in: (c: string, v: string[]) => T }>(q: T) => (kidIds ? q.in("kid_id", kidIds) : q);

  const [tx, dep, goals, subs, bdays, events] = await Promise.all([
    scoped(supabase.from("kid_transactions").select("*").order("date", { ascending: false }).order("created_at", { ascending: false }).limit(1000)),
    scoped(supabase.from("kid_goal_deposits").select("*").order("date", { ascending: false }).limit(2000)),
    scoped(supabase.from("kid_goals").select("*").order("created_at")),
    scoped(supabase.from("kid_subscriptions").select("*").order("created_at")),
    scoped(supabase.from("kid_birthdays").select("*").order("created_at")),
    scoped(supabase.from("kid_events").select("*").order("date").limit(1000)),
  ]);

  return {
    transactions: (tx.data ?? []).map((t) => ({ ...t, amount: num(t.amount), hours: t.hours === null ? null : num(t.hours) })) as KidTransaction[],
    deposits: (dep.data ?? []).map((d) => ({ ...d, amount: num(d.amount) })) as KidDeposit[],
    goals: (goals.data ?? []).map((g) => ({ ...g, target_amount: num(g.target_amount) })) as KidGoal[],
    subscriptions: (subs.data ?? []).map((s) => ({ ...s, amount: num(s.amount) })) as KidSubscription[],
    birthdays: (bdays.data ?? []).map((b) => ({ ...b, budget: b.budget === null ? null : num(b.budget) })) as KidBirthday[],
    events: (events.data ?? []) as KidEvent[],
  };
}
