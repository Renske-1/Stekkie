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
}
