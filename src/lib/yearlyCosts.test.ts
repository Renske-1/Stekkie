import { describe, expect, it } from "vitest";
import { yearlyCosts } from "./yearlyCosts";

const sections = { uit: { type: "uitgaven", role: "normaal" }, spaar: { type: "uitgaven", role: "sparen" }, in: { type: "inkomsten" } };
const item = (over: object) => ({ id: "x", name: "Post", section_id: "uit", amount: 120, frequency: "jaar", months: null, ...over });

describe("yearlyCosts", () => {
  it("rekent een jaarpost om naar een maandbedrag", () => {
    const { entries, reservePerMonth } = yearlyCosts([item({ name: "Wegenbelasting", amount: 600 })], sections, 10);
    expect(entries[0]).toMatchObject({ name: "Wegenbelasting", when: "jaarlijks", perMonth: 50, monthsAway: null });
    expect(reservePerMonth).toBe(50);
  });

  it("neemt kwartaalposten en posten met vaste maanden mee, op volgorde van wanneer ze komen", () => {
    const { entries } = yearlyCosts(
      [
        item({ id: "a", name: "Gemeente", amount: 300, frequency: "kwartaal" }),
        item({ id: "b", name: "Verzekering", amount: 240, months: [1, 7] }),
        item({ id: "c", name: "Zwembad", amount: 100, months: [11] }),
      ],
      sections,
      10,
    );
    expect(entries.map((e) => e.name)).toEqual(["Zwembad", "Verzekering", "Gemeente"]);
    expect(entries[0]).toMatchObject({ monthsAway: 1, perMonth: 100 / 12 });
    expect(entries[1]).toMatchObject({ monthsAway: 3, perMonth: 40, when: "jan, jul" });
    expect(entries[2]).toMatchObject({ monthsAway: null, perMonth: 100, when: "elk kwartaal" });
  });

  it("slaat maandposten, schattingen, sparen en inkomsten over", () => {
    const { entries } = yearlyCosts(
      [
        item({ name: "Huur", frequency: "maand" }),
        item({ name: "Schatting", is_estimate: true }),
        item({ name: "Spaarpot", section_id: "spaar" }),
        item({ name: "Bonus", section_id: "in" }),
        item({ name: "Onbekende sectie", section_id: "weg" }),
        item({ name: "Elke maand", frequency: "jaar", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }),
      ],
      sections,
      3,
    );
    expect(entries).toEqual([]);
  });

  it("telt de maand zelf als 0 maanden verderop", () => {
    expect(yearlyCosts([item({ months: [10] })], sections, 10).entries[0].monthsAway).toBe(0);
  });
});
