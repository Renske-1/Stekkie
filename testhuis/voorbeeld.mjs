// Voorbeeldgegevens voor het testhuishouden. Alles is verzonnen.
import { TEST_USERS } from "./server.mjs";

const SECTIONS = [
  ["Wonen", "wonen", [["Hypotheek", 1200, "maand"], ["Schilderwerk", 1200, "jaar", "onderhoud"]]],
  ["Verzekeringen", "normaal", [["Inboedel", 18.5, "maand"], ["Zorgverzekering", 160, "maand"]]],
  ["Vervoer", "normaal", [["Benzine", 120, "maand"], ["Autoreparatie", 50, "maand", "onderhoud"]]],
  ["Persoonlijk", "normaal", [["Vakantie", 200, "maand", "reservering"], ["Cadeaus", 40, "maand", "reservering"], ["Onverwachte uitgaven", 75, "maand", "buffer"]]],
];

export async function vulVoorbeeld(db) {
  const user = TEST_USERS.test.id;
  await db.query("delete from budget_sections where user_id = $1", [user]);
  await db.query("insert into household_settings (owner_id) values ($1) on conflict do nothing", [user]);
  await db.query("update house_settings set welcome_dismissed = true where user_id = $1", [user]);
  const section = async (label, type, role, order) =>
    (await db.query("insert into budget_sections (user_id, label, type, role, sort_order) values ($1, $2, $3, $4, $5) returning id", [user, label, type, role, order])).rows[0].id;
  const item = (id, [name, amount, frequency, category = null]) =>
    db.query("insert into budget_items (user_id, section_id, name, amount, frequency, category, is_estimate) values ($1, $2, $3, $4, $5, $6, false)", [user, id, name, amount, frequency, category]);

  await item(await section("Inkomen", "inkomsten", "normaal", 0), ["Salaris", 3200, "maand"]);
  for (const [index, [label, role, items]] of SECTIONS.entries()) {
    const id = await section(label, "uitgaven", role, index);
    for (const row of items) await item(id, row);
  }
  await item(await section("Sparen", "uitgaven", "sparen", 9), ["Spaarrekening", 250, "maand"]);

  // Iets voor de komende dagen en in de potjes, zodat Overzicht er gebruikt uitziet.
  const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  for (const table of ["calendar_events", "meal_plan", "household_tasks", "reserve_entries", "reserve_pots"]) await db.query(`delete from ${table} where user_id = $1`, [user]);
  await db.query("insert into calendar_events (user_id, title, date, all_day, start_time) values ($1, 'Tandarts', $2, false, '15:30')", [user, day(1)]);
  await db.query("insert into meal_plan (user_id, date, meal) values ($1, $2, 'Pasta pesto')", [user, day(0)]);
  await db.query("insert into household_tasks (user_id, title, due_date) values ($1, 'Ramen lappen', $2)", [user, day(-1)]);
  await db.query("insert into reserve_pots (user_id, category, start_date, start_amount) values ($1, 'reservering', $2, 1900), ($1, 'onderhoud', $2, 450)", [user, day(0)]);
}
